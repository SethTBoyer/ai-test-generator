/**
 * Provider factory.
 *
 * Reads environment configuration and returns the right LLMClient. This is
 * the ONLY place that decides which concrete provider to instantiate, so
 * swapping providers is a one-line env change (LLM_PROVIDER=anthropic).
 */
import type { LLMClient, ProviderName } from "./types.js";
import { OpenAIClient } from "./openai.js";
import { AnthropicClient } from "./anthropic.js";
import { DEFAULT_MODELS } from "./defaults.js";

export interface ProviderConfig {
  provider?: string;
  openAiKey?: string;
  anthropicKey?: string;
  /** Optional model override, e.g. via LLM_MODEL env var. */
  model?: string;
}

/**
 * Build an LLMClient from config (typically derived from process.env).
 * Throws a clear, actionable error if the chosen provider isn't configured.
 */
export function createLLMClient(config: ProviderConfig): LLMClient {
  const provider = (config.provider ?? "anthropic").toLowerCase() as ProviderName;

  switch (provider) {
    case "openai": {
      if (!config.openAiKey) {
        throw new Error(
          "LLM_PROVIDER=openai but OPENAI_API_KEY is not set. " +
            "Add it to your .env file."
        );
      }
      return new OpenAIClient(
        config.openAiKey,
        config.model ?? DEFAULT_MODELS.openai
      );
    }
    case "anthropic": {
      if (!config.anthropicKey) {
        throw new Error(
          "LLM_PROVIDER=anthropic but ANTHROPIC_API_KEY is not set. " +
            "Add it to your .env file."
        );
      }
      return new AnthropicClient(
        config.anthropicKey,
        config.model ?? DEFAULT_MODELS.anthropic
      );
    }
    default:
      throw new Error(
        `Unknown LLM_PROVIDER "${config.provider}". ` +
          `Supported values: "openai", "anthropic".`
      );
  }
}

/** Convenience helper that reads directly from process.env. */
export function createLLMClientFromEnv(): LLMClient {
  return createLLMClient({
    provider: process.env.LLM_PROVIDER,
    openAiKey: process.env.OPENAI_API_KEY,
    anthropicKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.LLM_MODEL,
  });
}
