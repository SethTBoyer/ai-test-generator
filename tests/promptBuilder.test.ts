import { describe, it, expect } from "vitest";
import { PromptBuilder } from "../src/core/promptBuilder.js";
import { TestCaseParser } from "../src/core/testCaseParser.js";
import type { LLMClient, LLMCompletionOptions } from "../src/llm/types.js";

describe("PromptBuilder", () => {
  const builder = new PromptBuilder();

  it("includes the requirement text in the user message", () => {
    const prompt = builder.build("As a user I want to log in");
    expect(prompt.messages[0].content).toContain("As a user I want to log in");
  });

  it("sets a system prompt that pins the JSON schema", () => {
    const prompt = builder.build("anything");
    expect(prompt.system).toContain("testCases");
    expect(prompt.system).toContain("expectedResult");
  });

  it("honors a custom count", () => {
    const prompt = builder.build("req", { count: 15 });
    expect(prompt.messages[0].content).toContain("15");
  });

  it("includes focus types when provided", () => {
    const prompt = builder.build("req", { focusTypes: ["security", "boundary"] });
    expect(prompt.messages[0].content).toContain("security");
    expect(prompt.messages[0].content).toContain("boundary");
  });

  it("throws on an empty requirement", () => {
    expect(() => builder.build("   ")).toThrow(/empty/i);
  });
});

/**
 * A fake LLMClient proves the provider abstraction works: the rest of the
 * pipeline can be exercised end-to-end with zero network calls.
 */
class MockLLMClient implements LLMClient {
  public readonly model = "mock-model";
  constructor(private readonly cannedResponse: string) {}
  async complete(_options: LLMCompletionOptions): Promise<string> {
    return this.cannedResponse;
  }
}

describe("end-to-end pipeline with a mock client", () => {
  it("builds a prompt, 'calls' the model, and parses the result", async () => {
    const canned = JSON.stringify({
      testCases: [
        {
          id: "TC-001",
          title: "Mocked case",
          type: "functional",
          steps: ["step one"],
          expectedResult: "it works",
        },
      ],
    });

    const client = new MockLLMClient(canned);
    const builder = new PromptBuilder();
    const parser = new TestCaseParser();

    const prompt = builder.build("Some requirement");
    const raw = await client.complete(prompt);
    const cases = parser.parse(raw);

    expect(cases).toHaveLength(1);
    expect(cases[0].title).toBe("Mocked case");
    expect(client.model).toBe("mock-model");
  });
});
