/**
 * OpenAI implementation of the LLMClient interface.
 *
 * Wraps the official `openai` SDK. Reads the API key from the constructor
 * (the factory pulls it from the environment) so this class itself stays
 * easy to instantiate in tests with a fake key.
 */
import OpenAI from "openai";
import type { LLMClient, LLMCompletionOptions } from "./types.js";
import { DEFAULT_MODELS } from "./defaults.js";

export class OpenAIClient implements LLMClient {
  public readonly model: string;
  private readonly client: OpenAI;

  constructor(apiKey: string, model = DEFAULT_MODELS.openai) {
    if (!apiKey) {
      throw new Error("OpenAIClient requires an API key.");
    }
    this.model = model;
    this.client = new OpenAI({ apiKey });
  }

  async complete(options: LLMCompletionOptions): Promise<string> {
    // OpenAI takes the system prompt as a message with role "system".
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    if (options.system) {
      messages.push({ role: "system", content: options.system });
    }
    for (const m of options.messages) {
      messages.push({ role: m.role, content: m.content });
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 2048,
      // Ask for JSON directly — reduces parsing failures.
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned an empty response.");
    }
    return content;
  }
}
