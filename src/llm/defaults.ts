/**
 * Default model identifiers, defined once.
 *
 * These are the fallbacks used when the user does NOT set LLM_MODEL in their
 * environment. Keeping them in a single file means there is exactly one place
 * to update when a default changes — the client classes and the factory all
 * reference these constants rather than hardcoding their own strings.
 */
import type { ProviderName } from "./types.js";

export const DEFAULT_MODELS: Record<ProviderName, string> = {
  openai: "gpt-4o",
  anthropic: "claude-haiku-4-5-20251001",
};
