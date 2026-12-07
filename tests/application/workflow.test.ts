import { describe, expect, it } from "vitest";
import { analyzeSource, convertSource } from "../../src/application/workflow";
import { SEMANTIC_DIAGNOSTIC_CODES } from "../../src/diagnostics";

describe("application workflow", () => {
  it("uses the semantic provider to report completeness and references", () => {
    const result = analyzeSource("System = ref Missing");

    expect(result.syntaxValid).toBe(true);
    expect(result.status).toBe("valid_incomplete");
    expect(result.diagnostics[0]).toMatchObject({
      code: SEMANTIC_DIAGNOSTIC_CODES.undefinedReference,
      severity: "warning",
    });
  });

  it("reports referenced sub-equation continuations as resolved", () => {
    const result = analyzeSource("System = ref A\nA = i1 . C");

    expect(result.status).toBe("valid_complete");
    expect(result.diagnostics).toEqual([]);
  });

  it("reports an entry equation continuation as unresolved", () => {
    const result = analyzeSource("System = i1 . C");

    expect(result.status).toBe("valid_incomplete");
    expect(result.diagnostics[0]).toMatchObject({
      code: SEMANTIC_DIAGNOSTIC_CODES.unresolvedContinuation,
      severity: "warning",
      equationName: "System",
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

  it("converts with the default semantic provider and preserves incomplete input", () => {
    const result = convertSource("System = i1 . ref Next", "SD", "SMD");

    expect(result.output).toBe("System = i1 . ref Next");
    expect(result.reparsed).toBe(true);
    expect(result.status).toBe("success_with_warnings");
    expect(result.diagnostics.map(({ code }) => code)).toEqual([
      SEMANTIC_DIAGNOSTIC_CODES.undefinedReference,
      "CONVERSION_INCOMPLETE_SOURCE",
      "CONVERSION_UNRESOLVED_REFERENCE",
    ]);
  });

  it("uses target-specific synchronized-parallel rules in the real workflow", () => {
    const source =
      "System = (ref A par ref B) >> ref Done\nA = i1 >> C\nB = i2 >> C\nDone = i3";

    const smd = convertSource(source, "SMD", "SMD");
    const ad = convertSource(source, "SMD", "AD");

    expect(smd.status).toBe("success");
    expect(ad.status).toBe("success");
    expect(smd.output).toContain("System = ref A par ref B >> ref Done");
    expect(ad.output).toContain(
      "System = fork(ref A, ref B) >> join >> ref Done",
    );
    expect(ad.appliedRules).toContain(
      "assignment.parallel.to-ad.fork-join",
    );
    expect(smd.reparsed).toBe(true);
    expect(ad.reparsed).toBe(true);
  });

  it("lowers the supported AD default fork/join pattern through the real workflow", () => {
    const source =
      "System = fork(ref A, ref B) >> join >> ref Done\nA = i1 >> C\nB = i2 >> C\nDone = i3";

    const smd = convertSource(source, "AD", "SMD");

    expect(smd.status).toBe("success");
    expect(smd.output).toContain("System = ref A par ref B >> ref Done");
    expect(smd.appliedRules).toContain(
      "assignment.ad-fork-join.to-smd.orthogonal-completion",
    );
    expect(smd.reparsed).toBe(true);
  });

  it("converts the supported AD default fork/join pattern to an SD fragment", () => {
    const result = convertSource("System = fork(i1, i2) >> join >> i3", "AD", "SD");

    expect(result.status).toBe("success");
    expect(result.output).toBe("System = i1 par i2 >> i3");
    expect(result.appliedRules).toContain(
      "assignment.ad-fork-join.to-sd.parallel-fragment",
    );
    expect(result.reparsed).toBe(true);
  });
});
