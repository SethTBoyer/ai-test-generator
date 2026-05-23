# Architecture

## Design goals

1. **Provider-agnostic core.** The prompt-building and parsing logic must
   never depend on a specific LLM SDK. This keeps the business logic
   testable and lets you swap OpenAI ↔ Anthropic (or add a local model)
   with a one-line env change.
2. **Defensive parsing.** LLM output is untrusted. The parser tolerates
   code fences and stray prose, validates against the domain schema, and
   backfills sensible defaults rather than crashing on minor deviations.
3. **Thin entrypoint.** The CLI only does argument parsing, I/O, and
   orchestration. All logic that's worth testing lives in `core/`.

## Layers

```
        ┌─────────────┐
        │   cli.ts     │   arg parsing, file I/O, console output
        └──────┬──────┘
               │ orchestrates
   ┌───────────┼────────────┐
   ▼           ▼            ▼
PromptBuilder  LLMClient   TestCaseParser
 (core)        (llm/)       (core)
               │
   ┌───────────┴───────────┐
   ▼                       ▼
OpenAIClient          AnthropicClient
```

`core/` depends only on the `LLMClient` *interface* (`llm/types.ts`), never
on `openai.ts` or `anthropic.ts` directly. The `factory.ts` is the single
place that knows about concrete providers.

## Why an interface, not inheritance?

The `LLMClient` interface has one method (`complete`). A fake implementation
is trivial to write (see `tests/promptBuilder.test.ts`), which means the
whole generate-and-parse pipeline can be tested end-to-end with no network
calls and no API keys.

## Extending it

- **Add a provider:** implement `LLMClient` in a new file under `llm/`, then
  add a case to `createLLMClient` in `factory.ts`.
- **Change output format:** the `GenerationResult` type in `core/types.ts`
  is the contract; update it and the CLI's writer together.
- **Add export formats (CSV, Markdown, Gherkin):** add a `formatters/`
  module that takes `GenerationResult` and returns a string.
