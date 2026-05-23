# AI-Augmented Test Case Generator

A CLI tool that turns a user story, requirement, or product flow into
structured, high-coverage test cases using an LLM (OpenAI or Anthropic).
It outputs readable results to the console and writes a clean JSON file you
can feed into a test-management tool or automation framework.

> A portfolio project demonstrating LLM integration, a provider-agnostic
> architecture, defensive parsing of model output, and a properly tested
> TypeScript codebase.

## Features

- Accepts input from a **file** or **inline text**.
- **Swappable LLM provider** (OpenAI / Anthropic) via a single env var.
- **Robust parser** that tolerates code fences and stray prose, validates
  every field, and backfills sensible defaults.
- Outputs structured JSON: `id`, `title`, `type`, `priority`, `steps`,
  `expectedResult`, optional `preconditions`.
- Unit-tested core with a mock LLM client (no API key needed to run tests).

## Project structure

```
src/
  llm/          Provider abstraction (interface + OpenAI + Anthropic + factory)
  core/         Prompt building, response parsing, domain types
  cli.ts        CLI entrypoint
  index.ts      Library exports
tests/          Unit tests (parser, prompt builder, mocked pipeline)
docs/           Architecture notes
examples/       Sample user story + sample output
```

## Setup

```bash
git clone <your-repo-url>
cd ai-test-gen
npm install
cp .env.example .env   # then add your API key
```

## Environment variables

| Variable            | Required          | Description                                   |
| ------------------- | ----------------- | --------------------------------------------- |
| `LLM_PROVIDER`      | no (default openai) | `openai` or `anthropic`                     |
| `LLM_MODEL`         | no                | Model override (e.g. `gpt-4o`)                |
| `OPENAI_API_KEY`    | if provider=openai| Your OpenAI API key                           |
| `ANTHROPIC_API_KEY` | if provider=anthropic | Your Anthropic API key                    |

## How to run

Using a requirement file:

```bash
npm run generate -- ./examples/user-story.md
```

Inline text:

```bash
npm run generate -- --text "As a user, I want to reset my password via email"
```

With options:

```bash
npm run generate -- ./examples/user-story.md --count 10 --out my-tests.json
```

Build and run the compiled version:

```bash
npm run build
node dist/cli.js ./examples/user-story.md
```

Run the tests (no API key required):

```bash
npm test
```

## Example console output

```
Generating test cases with gpt-4o...

Generated 7 test case(s)
Model: gpt-4o
============================================================

TC-001  (functional) [HIGH]
  Request reset link with a valid registered email
  Preconditions:
    - A user account exists with email user@example.com
  Steps:
    1. Navigate to the Forgot Password page
    2. Enter user@example.com in the email field
    3. Click the Send Reset Link button
  Expected: A confirmation message is shown and a reset email is delivered.

TC-002  (security) [HIGH]
  Request reset link with an unregistered email shows identical confirmation
  ...
============================================================
Written to /path/to/generated-tests.json
```

## Example JSON output

See [`examples/generated-tests.example.json`](./examples/generated-tests.example.json)
for a full sample. The shape is:

```json
{
  "sourceRequirement": "...",
  "generatedAt": "2026-05-23T14:30:00.000Z",
  "model": "gpt-4o",
  "testCases": [
    {
      "id": "TC-001",
      "title": "Request reset link with a valid registered email",
      "type": "functional",
      "priority": "high",
      "preconditions": ["A user account exists with email user@example.com"],
      "steps": ["Navigate to the Forgot Password page", "..."],
      "expectedResult": "A confirmation message is shown and an email is delivered."
    }
  ]
}
```

## Use as a library

```ts
import {
  PromptBuilder,
  TestCaseParser,
  createLLMClientFromEnv,
} from "ai-test-gen";

const client = createLLMClientFromEnv();
const prompt = new PromptBuilder().build("As a user, I want to log in");
const raw = await client.complete(prompt);
const cases = new TestCaseParser().parse(raw);
```

## Ideas for extending

- Export to CSV, Markdown, or Gherkin/`.feature` files.
- Add a `--review` mode that critiques an existing test suite.
- Generate Playwright/Cypress stubs from the structured steps.

## License

MIT
