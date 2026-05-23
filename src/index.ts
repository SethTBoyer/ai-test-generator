/**
 * Public library exports.
 *
 * This lets the project be consumed as a library (not just a CLI), e.g.:
 *   import { PromptBuilder, TestCaseParser, createLLMClient } from "ai-test-gen";
 */
export { PromptBuilder } from "./core/promptBuilder.js";
export { TestCaseParser } from "./core/testCaseParser.js";
export { createLLMClient, createLLMClientFromEnv } from "./llm/factory.js";

export type {
  TestCase,
  TestCaseType,
  TestPriority,
  GenerationResult,
} from "./core/types.js";
export type {
  LLMClient,
  LLMMessage,
  LLMCompletionOptions,
  ProviderName,
} from "./llm/types.js";
