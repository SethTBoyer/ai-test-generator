/**
 * Core domain types for the test case generator.
 *
 * These types are the single source of truth for what a "test case" is.
 * The parser validates LLM output against this shape, and the CLI writes
 * it to disk. Keep this file vendor-agnostic — no LLM SDK imports here.
 */

/** The category of test a case represents. */
export type TestCaseType =
  | "functional"
  | "negative"
  | "edge"
  | "boundary"
  | "security"
  | "performance"
  | "usability";

/** Severity / priority of the test case. */
export type TestPriority = "low" | "medium" | "high" | "critical";

/** A single, structured test case. */
export interface TestCase {
  /** Stable identifier, e.g. "TC-001". Assigned by the parser if missing. */
  id: string;
  /** Short human-readable summary of what is being tested. */
  title: string;
  /** The kind of test (see TestCaseType). */
  type: TestCaseType;
  /** Optional priority — useful for triage in a real suite. */
  priority?: TestPriority;
  /** Ordered list of actions the tester/automation performs. */
  steps: string[];
  /** The observable, verifiable outcome that means the test passed. */
  expectedResult: string;
  /** Optional preconditions that must hold before the steps run. */
  preconditions?: string[];
}

/** The full result of a generation run. */
export interface GenerationResult {
  /** The original requirement text that was fed in. */
  sourceRequirement: string;
  /** ISO timestamp of when generation happened. */
  generatedAt: string;
  /** Which provider/model produced these cases. */
  model: string;
  /** The generated, structured test cases. */
  testCases: TestCase[];
}
