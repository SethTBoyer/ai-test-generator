# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm test              # run all tests (no API key required)
npm run test:watch    # vitest in watch mode
npm run lint          # TypeScript type-check only (no separate ESLint config)
npm run generate -- ./examples/user-story.md          # run CLI from source via tsx
npm run generate -- --text "user story text" --count 10 --out out.json
npm run build         # tsc → dist/
node dist/cli.js ./examples/user-story.md             # run compiled CLI
```

Tests live in `tests/` and are matched by `tests/**/*.test.ts` (see `vitest.config.ts`). Run a single test file with `npx vitest run tests/testCaseParser.test.ts`.

## Architecture

The codebase has three clearly separated layers:

**`src/llm/`** — provider abstraction  
- `types.ts` defines `LLMClient` (one method: `complete`), `LLMMessage`, `LLMCompletionOptions`, and `ProviderName`. Nothing outside `llm/` imports concrete providers.  
- `openai.ts` and `anthropic.ts` each implement `LLMClient`.  
- `defaults.ts` holds the single source of truth for default model IDs (`gpt-4o`, `claude-haiku-4-5-20251001`).  
- `factory.ts` (not shown but referenced in `index.ts`) exposes `createLLMClient` and `createLLMClientFromEnv` — the only place that instantiates a concrete provider.

**`src/core/`** — provider-agnostic business logic  
- `promptBuilder.ts` (`PromptBuilder.build`) constructs `LLMCompletionOptions` from a requirement string. The system prompt pins the exact JSON schema the model must return.  
- `testCaseParser.ts` (`TestCaseParser.parse`) defensively parses raw LLM text: strips code fences/prose, validates against `TestCase`, and backfills defaults (e.g., auto-assigns `TC-00N` IDs).  
- `types.ts` defines `TestCase`, `GenerationResult`, `TestCaseType`, `TestPriority` — the domain schema shared by the parser and CLI.

**`src/cli.ts`** — thin orchestration layer  
Handles arg parsing (via `cac`), reads the requirement from a file or `--text`, calls `PromptBuilder` → `LLMClient` → `TestCaseParser`, prints to console, and writes `GenerationResult` JSON to disk. No testable logic belongs here.

**`src/index.ts`** — library re-exports  
Re-exports `PromptBuilder`, `TestCaseParser`, factory functions, and all types for programmatic use.

## Key invariants

- **`core/` never imports from `llm/openai.ts` or `llm/anthropic.ts`** — only from `llm/types.ts`. This is what enables mocking in tests.
- **Adding a provider** means: implement `LLMClient` in a new `llm/<name>.ts`, add a model entry to `defaults.ts`, and add a case to the factory. Nothing else changes.
- **Changing the output schema** means updating `GenerationResult`/`TestCase` in `core/types.ts`, the parser, and the CLI writer together.
- The project uses ESM (`"type": "module"`). Internal imports must use `.js` extensions (TypeScript resolves them to `.ts` at compile time).

## Environment

Copy `.env.example` to `.env`. Required vars: `OPENAI_API_KEY` (default provider) or `ANTHROPIC_API_KEY` when `LLM_PROVIDER=anthropic`. `LLM_MODEL` optionally overrides the default model.