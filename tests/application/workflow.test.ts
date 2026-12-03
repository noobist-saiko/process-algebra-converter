import { describe, expect, it } from "vitest";
import { analyzeSource, convertSource } from "../../src/application/workflow";

describe("application workflow", () => {
  it("reports valid syntax separately from semantic completeness", () => {
    const result = analyzeSource("System = ref Missing");

    expect(result.syntaxValid).toBe(true);
    expect(result.status).toBe("not_checked");
    expect(result.diagnostics[0]).toMatchObject({
      code: "SEMANTIC_ANALYSIS_PENDING",
      severity: "information",
    });
  });

  it("surfaces location-aware syntax errors and does not convert malformed input", () => {
    const analysis = analyzeSource("System = i1 .");
    const conversion = convertSource("System = i1 .", "SD", "AD");

    expect(analysis.status).toBe("syntax_error");
    expect(analysis.diagnostics[0]).toMatchObject({
      code: "PARSE_MISSING_OPERAND",
      equationName: "System",
      span: { start: { line: 1 } },
    });
    expect(conversion.status).toBe("syntax_error");
    expect(conversion.output).toBeNull();
    expect(conversion.reparsed).toBe(false);
  });

  it("converts syntactically valid input and reports semantic checks as pending", () => {
    const result = convertSource("System = i1 . ref Next", "SD", "SMD");

    expect(result.output).toBe("System = i1 . ref Next");
    expect(result.reparsed).toBe(true);
    expect(result.status).toBe("success_with_warnings");
    expect(result.diagnostics.map(({ code }) => code)).toEqual([
      "SEMANTIC_ANALYSIS_PENDING",
      "CONVERSION_COMPLETENESS_UNCHECKED",
      "CONVERSION_REFERENCE_UNCHECKED",
    ]);
  });
});
