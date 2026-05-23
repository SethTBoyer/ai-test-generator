/**
 * The provider-agnostic LLM contract.
 *
 * Every concrete provider (OpenAI, Anthropic, a mock for tests, a local
 * model, etc.) implements `LLMClient`. The rest of the app depends ONLY on
 * this interface, which is what makes providers swappable and the core
 * logic testable without network calls.
 */

/** A single chat message sent to the model. */
export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Options for a completion request. */
export interface LLMCompletionOptions {
  /** System instruction that frames the model's behavior. */
  system?: string;
  /** The conversation / prompt messages. */
  messages: LLMMessage[];
  /** Lower = more deterministic. Defaults are provider-specific. */
  temperature?: number;
  /** Max tokens to generate. */
  maxTokens?: number;
}

/** The minimal interface a provider must satisfy. */
export interface LLMClient {
  /** Human-readable model identifier, e.g. "gpt-4o" or "claude-opus-4". */
  readonly model: string;
  /** Send a completion request and return the raw text response. */
  complete(options: LLMCompletionOptions): Promise<string>;
}

/** Supported provider identifiers, selected via the LLM_PROVIDER env var. */
export type ProviderName = "openai" | "anthropic";
