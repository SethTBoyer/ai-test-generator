#!/usr/bin/env node
/**
 * GeneratorCLI — the command-line entrypoint.
 *
 * Responsibilities:
 *   1. Parse CLI arguments (a file path OR an inline requirement string).
 *   2. Load the requirement text.
 *   3. Build a prompt, call the configured LLM, parse the response.
 *   4. Pretty-print results to the console and write generated-tests.json.
 *
 * Orchestration only — all real logic lives in core/ and llm/, which keeps
 * this file thin and the logic unit-testable.
 */
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import "dotenv/config";

import { createLLMClientFromEnv } from "./llm/factory.js";
import { PromptBuilder } from "./core/promptBuilder.js";
import { TestCaseParser } from "./core/testCaseParser.js";
import type { GenerationResult, TestCase } from "./core/types.js";

interface CliArgs {
  /** A path to a requirement file, if provided. */
  inputFile?: string;
  /** An inline requirement string, if provided via --text. */
  inlineText?: string;
  /** Output path for the JSON file. */
  outputFile: string;
  /** How many cases to request. */
  count?: number;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { outputFile: "generated-tests.json" };
  const positionals: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case "--text":
      case "-t":
        args.inlineText = argv[++i];
        break;
      case "--out":
      case "-o":
        args.outputFile = argv[++i] ?? args.outputFile;
        break;
      case "--count":
      case "-n":
        args.count = Number(argv[++i]);
        break;
      case "--help":
      case "-h":
        printHelp();
        process.exit(0);
        break;
      default:
        positionals.push(arg);
    }
  }

  // First positional arg (if any) is treated as the input file path.
  if (positionals.length > 0) {
    args.inputFile = positionals[0];
  }
  return args;
}

function printHelp(): void {
  console.log(`
AI-Augmented Test Case Generator

Usage:
  ai-test-gen <path-to-requirement-file> [options]
  ai-test-gen --text "As a user, I want to reset my password" [options]

Options:
  -t, --text <string>   Provide the requirement inline instead of a file.
  -o, --out <path>      Output JSON file (default: generated-tests.json).
  -n, --count <number>  Approx. number of test cases to generate (default: 8).
  -h, --help            Show this help.

Environment:
  LLM_PROVIDER          "openai" (default) or "anthropic".
  LLM_MODEL             Optional model override.
  OPENAI_API_KEY        Required when LLM_PROVIDER=openai.
  ANTHROPIC_API_KEY     Required when LLM_PROVIDER=anthropic.
`);
}

async function loadRequirement(args: CliArgs): Promise<string> {
  if (args.inlineText) {
    return args.inlineText;
  }
  if (args.inputFile) {
    const path = resolve(process.cwd(), args.inputFile);
    if (!existsSync(path)) {
      throw new Error(`Input file not found: ${path}`);
    }
    return readFile(path, "utf-8");
  }
  throw new Error(
    "No input provided. Pass a file path or use --text. See --help."
  );
}

/** Render the test cases as readable console output. */
function printToConsole(result: GenerationResult): void {
  console.log("");
  console.log(`Generated ${result.testCases.length} test case(s)`);
  console.log(`Model: ${result.model}`);
  console.log("=".repeat(60));

  for (const tc of result.testCases) {
    const priority = tc.priority ? ` [${tc.priority.toUpperCase()}]` : "";
    console.log("");
    console.log(`${tc.id}  (${tc.type})${priority}`);
    console.log(`  ${tc.title}`);
    if (tc.preconditions?.length) {
      console.log(`  Preconditions:`);
      tc.preconditions.forEach((p) => console.log(`    - ${p}`));
    }
    console.log(`  Steps:`);
    tc.steps.forEach((s: string, i: number) =>
      console.log(`    ${i + 1}. ${s}`)
    );
    console.log(`  Expected: ${tc.expectedResult}`);
  }
  console.log("");
  console.log("=".repeat(60));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  // 1. Load the requirement.
  const requirement = (await loadRequirement(args)).trim();
  if (!requirement) {
    throw new Error("The requirement is empty.");
  }

  // 2. Build prompt + select provider.
  const client = createLLMClientFromEnv();
  const promptBuilder = new PromptBuilder();
  const parser = new TestCaseParser();

  console.log(`Generating test cases with ${client.model}...`);
  const prompt = promptBuilder.build(requirement, { count: args.count });

  // 3. Call the LLM and parse the response.
  const raw = await client.complete(prompt);
  const testCases: TestCase[] = parser.parse(raw);

  const result: GenerationResult = {
    sourceRequirement: requirement,
    generatedAt: new Date().toISOString(),
    model: client.model,
    testCases,
  };

  // 4. Output.
  printToConsole(result);

  const outPath = resolve(process.cwd(), args.outputFile);
  await writeFile(outPath, JSON.stringify(result, null, 2), "utf-8");
  console.log(`Written to ${outPath}`);
}

main().catch((err: unknown) => {
  console.error(`\nError: ${(err as Error).message}`);
  process.exit(1);
});
