import { describe, expect, test } from "bun:test"
import { LspTool } from "../../src/tool/lsp"

describe("LspTool schema", () => {
  test("accepts optional query parameter for workspaceSymbol", async () => {
    const tool = await LspTool.init()
    const result = tool.parameters.safeParse({
      operation: "workspaceSymbol",
      filePath: "src/Main.java",
      line: 1,
      character: 1,
      query: "ServiceImpl",
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.query).toBe("ServiceImpl")
    }
  })

  test("accepts workspaceSymbol without query (query is optional)", async () => {
    const tool = await LspTool.init()
    const result = tool.parameters.safeParse({
      operation: "workspaceSymbol",
      filePath: "src/Main.java",
      line: 1,
      character: 1,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.query).toBeUndefined()
    }
  })

  test("ignores query for non-workspaceSymbol operations", async () => {
    const tool = await LspTool.init()
    const result = tool.parameters.safeParse({
      operation: "goToDefinition",
      filePath: "src/Main.java",
      line: 10,
      character: 5,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.query).toBeUndefined()
    }
  })
})
