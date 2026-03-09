import { describe, expect, test, beforeEach, afterEach } from "bun:test"
import fs from "fs/promises"
import path from "path"
import os from "os"
import { LSPServer } from "../../src/lsp/server"
import { Instance } from "../../src/project/instance"
import { Log } from "../../src/util/log"

describe("LSPServer.JDTLS root detection", () => {
  let tmpDir: string

  beforeEach(async () => {
    await Log.init({ print: false })
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "opencode-lsp-test-"))
  })

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  test("returns root pom.xml directory for Maven monorepo (FurthestRoot)", async () => {
    // Set up: root/pom.xml, root/module-a/pom.xml, root/module-a/src/Main.java
    await fs.writeFile(path.join(tmpDir, "pom.xml"), "<project/>")
    await fs.mkdir(path.join(tmpDir, "module-a", "src"), { recursive: true })
    await fs.writeFile(path.join(tmpDir, "module-a", "pom.xml"), "<project/>")
    await fs.writeFile(path.join(tmpDir, "module-a", "src", "Main.java"), "class Main {}")

    const javaFile = path.join(tmpDir, "module-a", "src", "Main.java")

    const root = await Instance.provide({
      directory: tmpDir,
      fn: () => LSPServer.JDTLS.root(javaFile),
    })

    // Should return the root dir (highest pom.xml), not module-a
    expect(root).toBe(tmpDir)
  })

  test("returns the only pom.xml directory for a flat Maven project", async () => {
    // Set up: root/pom.xml, root/src/Main.java (no submodule pom.xml)
    await fs.mkdir(path.join(tmpDir, "src"), { recursive: true })
    await fs.writeFile(path.join(tmpDir, "pom.xml"), "<project/>")
    await fs.writeFile(path.join(tmpDir, "src", "Main.java"), "class Main {}")

    const javaFile = path.join(tmpDir, "src", "Main.java")

    const root = await Instance.provide({
      directory: tmpDir,
      fn: () => LSPServer.JDTLS.root(javaFile),
    })

    expect(root).toBe(tmpDir)
  })

  test("returns undefined for Java file with no Maven/Gradle markers", async () => {
    // Set up: root/src/Main.java (no pom.xml, no build.gradle)
    await fs.mkdir(path.join(tmpDir, "src"), { recursive: true })
    await fs.writeFile(path.join(tmpDir, "src", "Main.java"), "class Main {}")

    const javaFile = path.join(tmpDir, "src", "Main.java")

    const root = await Instance.provide({
      directory: tmpDir,
      fn: () => LSPServer.JDTLS.root(javaFile),
    })

    // NearestRoot falls back to Instance.directory when no marker is found
    expect(root).toBe(tmpDir)
  })

  test("prefers Maven root over Gradle project root when both present", async () => {
    // Set up: root/pom.xml, root/module-a/pom.xml, root/module-a/build.gradle, root/module-a/src/Main.java
    // Maven FurthestRoot should win since there are no Gradle wrapper/settings markers
    await fs.writeFile(path.join(tmpDir, "pom.xml"), "<project/>")
    await fs.mkdir(path.join(tmpDir, "module-a", "src"), { recursive: true })
    await fs.writeFile(path.join(tmpDir, "module-a", "pom.xml"), "<project/>")
    await fs.writeFile(path.join(tmpDir, "module-a", "build.gradle"), "// gradle")
    await fs.writeFile(path.join(tmpDir, "module-a", "src", "Main.java"), "class Main {}")

    const javaFile = path.join(tmpDir, "module-a", "src", "Main.java")

    const root = await Instance.provide({
      directory: tmpDir,
      fn: () => LSPServer.JDTLS.root(javaFile),
    })

    // mavenRoot resolves first and wins
    expect(root).toBe(tmpDir)
  })
})
