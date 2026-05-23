/**
 * PromptBuilder
 *
 * Turns a raw requirement / user story into a well-structured prompt for
 * the LLM. Centralizing prompt construction here means you can tune prompt
 * quality in one place and unit-test the output deterministically.
 *
 * The system prompt frames the model as a senior QA engineer and pins down
 * the exact JSON schema we expect back, which dramatically improves the
 * reliability of downstream parsing.
 */
import type { LLMCompletionOptions } from "../llm/types.js";

export interface PromptOptions {
  /** How many test cases to request (default 8). */
  count?: number;
  /** Which test types to emphasize. */
  focusTypes?: string[];
}

const SYSTEM_PROMPT = `You are a senior QA engineer who writes precise, high-coverage test cases.
You think about the happy path, negative paths, edge cases, boundary values,
and security/usability concerns where relevant.

You ALWAYS respond with a single valid JSON object and nothing else — no
markdown, no code fences, no commentary. The object must have this shape:

{
  "testCases": [
    {
      "id": "TC-001",
      "title": "string — concise summary",
      "type": "functional | negative | edge | boundary | security | performance | usability",
      "priority": "low | medium | high | critical",
      "preconditions": ["optional array of strings"],
      "steps": ["ordered", "list", "of", "actions"],
      "expectedResult": "string — the observable, verifiable outcome"
    }
  ]
}

Rules:
- Each test case must be independently executable.
- "steps" must be concrete and ordered.
- "expectedResult" must be verifiable (avoid vague language like "works correctly").
- Cover a mix of types, not just the happy path.`;

export class PromptBuilder {
  /**
   * Build the full set of completion options (system + user message) for a
   * given requirement.
   */
  build(requirement: string, options: PromptOptions = {}): LLMCompletionOptions {
    const trimmed = requirement.trim();
    if (!trimmed) {
      throw new Error("Cannot build a prompt from an empty requirement.");
    }

    const count = options.count ?? 8;
    const focus =
      options.focusTypes && options.focusTypes.length > 0
        ? `Emphasize these test types: ${options.focusTypes.join(", ")}.\n`
        : "";

    const userMessage = `Generate approximately ${count} test cases for the following requirement.
${focus}
--- REQUIREMENT START ---
${trimmed}
--- REQUIREMENT END ---

Respond with the JSON object described in your instructions.`;

    return {
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
      temperature: 0.3,
      maxTokens: 2048,
    };
  }
}
