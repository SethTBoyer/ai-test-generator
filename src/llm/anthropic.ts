/**
 * Anthropic implementation of the LLMClient interface.
 *
 * Wraps the official `@anthropic-ai/sdk`. Note the API shape differs from
 * OpenAI: the system prompt is a top-level parameter (not a message), and
 * the response content comes back as an array of content blocks.
 */
import Anthropic from "@anthropic-ai/sdk";
import type { LLMClient, LLMCompletionOptions } from "./types.js";
import { DEFAULT_MODELS } from "./defaults.js";

export class AnthropicClient implements LLMClient {
  public readonly model: string;
  private readonly client: Anthropic;

  constructor(apiKey: string, model = DEFAULT_MODELS.anthropic) {
    if (!apiKey) {
      throw new Error("AnthropicClient requires an API key.");
    }
    this.model = model;
    this.client = new Anthropic({ apiKey });
  }

  async complete(options: LLMCompletionOptions): Promise<string> {
    // Anthropic only accepts "user" / "assistant" roles in messages;
    // the system prompt is passed separately.
    const messages = options.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    const response = await this.client.messages.create({
      model: this.model,
      system: options.system,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 2048,
    });

    // Concatenate any text blocks in the response.
    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    if (!text) {
      throw new Error("Anthropic returned an empty response.");
    }
    return text;
  }
}
