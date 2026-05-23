import { describe, it, expect } from "vitest";
import { TestCaseParser } from "../src/core/testCaseParser.js";

const parser = new TestCaseParser();

describe("TestCaseParser", () => {
  it("parses a clean { testCases: [...] } object", () => {
    const raw = JSON.stringify({
      testCases: [
        {
          id: "TC-001",
          title: "Login with valid credentials",
          type: "functional",
          priority: "high",
          steps: ["Enter username", "Enter password", "Click login"],
          expectedResult: "User is logged in",
        },
      ],
    });

    const result = parser.parse(raw);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("TC-001");
    expect(result[0].type).toBe("functional");
    expect(result[0].steps).toHaveLength(3);
  });

  it("strips markdown code fences before parsing", () => {
    const raw =
      "```json\n" +
      JSON.stringify({
        testCases: [
          {
            title: "Edge case",
            type: "edge",
            steps: ["Do thing"],
            expectedResult: "Thing happened",
          },
        ],
      }) +
      "\n```";

    const result = parser.parse(raw);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Edge case");
  });

  it("recovers JSON surrounded by stray prose", () => {
    const raw =
      'Sure! Here are your tests:\n{"testCases":[{"title":"X","type":"functional","steps":["a"],"expectedResult":"b"}]}\nLet me know if you need more.';

    const result = parser.parse(raw);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("X");
  });

  it("backfills a padded ID when the model omits one", () => {
    const raw = JSON.stringify({
      testCases: [
        { title: "No id here", type: "functional", steps: ["a"], expectedResult: "b" },
      ],
    });

    const result = parser.parse(raw);
    expect(result[0].id).toBe("TC-001");
  });

  it("defaults an unknown type to 'functional' instead of failing", () => {
    const raw = JSON.stringify({
      testCases: [
        { title: "Weird type", type: "banana", steps: ["a"], expectedResult: "b" },
      ],
    });

    const result = parser.parse(raw);
    expect(result[0].type).toBe("functional");
  });

  it("accepts a bare array as well as a wrapped object", () => {
    const raw = JSON.stringify([
      { title: "Bare", type: "functional", steps: ["a"], expectedResult: "b" },
    ]);

    const result = parser.parse(raw);
    expect(result).toHaveLength(1);
  });

  it("throws when steps are missing", () => {
    const raw = JSON.stringify({
      testCases: [{ title: "No steps", type: "functional", steps: [], expectedResult: "b" }],
    });

    expect(() => parser.parse(raw)).toThrow(/no steps/i);
  });

  it("throws on non-JSON input", () => {
    expect(() => parser.parse("this is not json at all")).toThrow(
      /No JSON object found/i
    );
  });

  it("throws when a required field is missing", () => {
    const raw = JSON.stringify({
      testCases: [{ title: "Missing expectedResult", type: "functional", steps: ["a"] }],
    });

    expect(() => parser.parse(raw)).toThrow(/expectedResult/i);
  });
});
