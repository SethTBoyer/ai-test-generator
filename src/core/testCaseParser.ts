/**
 * TestCaseParser
 *
 * Converts a raw LLM text response into validated, structured TestCase
 * objects. This is the defensive boundary between "untrusted model output"
 * and "data we write to disk", so it:
 *   - tolerates code fences / stray prose around the JSON,
 *   - validates each field against the domain types,
 *   - normalizes / backfills values (e.g. assigns IDs if missing),
 *   - throws clear errors when output is unusable.
 */
import type { TestCase, TestCaseType, TestPriority } from "./types.js";

const VALID_TYPES: TestCaseType[] = [
  "functional",
  "negative",
  "edge",
  "boundary",
  "security",
  "performance",
  "usability",
];

const VALID_PRIORITIES: TestPriority[] = ["low", "medium", "high", "critical"];

export class TestCaseParser {
  /**
   * Parse the raw model response into TestCase[].
   * @throws if no valid JSON object can be recovered.
   */
  parse(raw: string): TestCase[] {
    const json = this.extractJson(raw);

    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch (err) {
      throw new Error(
        `Failed to parse LLM response as JSON: ${(err as Error).message}`
      );
    }

    const rawCases = this.extractCasesArray(data);

    return rawCases.map((item, index) => this.normalizeCase(item, index));
  }

  /**
   * Pull a JSON object out of a response that might be wrapped in markdown
   * code fences or surrounded by prose. Falls back to the first {...} block.
   */
  private extractJson(raw: string): string {
    const trimmed = raw.trim();

    // Strip ```json ... ``` or ``` ... ``` fences if present.
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      return fenceMatch[1].trim();
    }

    // If it already looks like a bare object or array, use it as-is.
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return trimmed;
    }

    // Otherwise grab the first balanced-looking {...} or [...] span,
    // whichever appears first in the text.
    const objStart = trimmed.indexOf("{");
    const arrStart = trimmed.indexOf("[");
    const startsWithArray =
      arrStart !== -1 && (objStart === -1 || arrStart < objStart);

    const openIdx = startsWithArray ? arrStart : objStart;
    const closeIdx = startsWithArray
      ? trimmed.lastIndexOf("]")
      : trimmed.lastIndexOf("}");

    if (openIdx !== -1 && closeIdx !== -1 && closeIdx > openIdx) {
      return trimmed.slice(openIdx, closeIdx + 1);
    }

    throw new Error("No JSON object found in LLM response.");
  }

  /** Accept either { testCases: [...] } or a bare array [...]. */
  private extractCasesArray(data: unknown): unknown[] {
    if (Array.isArray(data)) {
      return data;
    }
    if (
      data &&
      typeof data === "object" &&
      Array.isArray((data as { testCases?: unknown }).testCases)
    ) {
      return (data as { testCases: unknown[] }).testCases;
    }
    throw new Error(
      'Expected a JSON object with a "testCases" array (or a bare array).'
    );
  }

  /** Validate + normalize a single raw case into a TestCase. */
  private normalizeCase(item: unknown, index: number): TestCase {
    if (!item || typeof item !== "object") {
      throw new Error(`Test case at index ${index} is not an object.`);
    }
    const obj = item as Record<string, unknown>;

    const title = this.asString(obj.title, `title (case ${index})`);
    const expectedResult = this.asString(
      obj.expectedResult,
      `expectedResult (case ${index})`
    );

    const steps = this.asStringArray(obj.steps, `steps (case ${index})`);
    if (steps.length === 0) {
      throw new Error(`Test case "${title}" has no steps.`);
    }

    return {
      id: this.normalizeId(obj.id, index),
      title,
      type: this.normalizeType(obj.type),
      priority: this.normalizePriority(obj.priority),
      steps,
      expectedResult,
      preconditions: this.optionalStringArray(obj.preconditions),
    };
  }

  private normalizeId(value: unknown, index: number): string {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    // Backfill a stable, padded ID if the model omitted one.
    return `TC-${String(index + 1).padStart(3, "0")}`;
  }

  private normalizeType(value: unknown): TestCaseType {
    if (typeof value === "string") {
      const lower = value.toLowerCase().trim();
      if ((VALID_TYPES as string[]).includes(lower)) {
        return lower as TestCaseType;
      }
    }
    // Default to "functional" rather than failing the whole run.
    return "functional";
  }

  private normalizePriority(value: unknown): TestPriority | undefined {
    if (typeof value === "string") {
      const lower = value.toLowerCase().trim();
      if ((VALID_PRIORITIES as string[]).includes(lower)) {
        return lower as TestPriority;
      }
    }
    return undefined;
  }

  private asString(value: unknown, field: string): string {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Missing or invalid required string field: ${field}.`);
    }
    return value.trim();
  }

  private asStringArray(value: unknown, field: string): string[] {
    if (!Array.isArray(value)) {
      throw new Error(`Field ${field} must be an array of strings.`);
    }
    return value
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  private optionalStringArray(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }
    const arr = value
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.trim())
      .filter(Boolean);
    return arr.length > 0 ? arr : undefined;
  }
}
