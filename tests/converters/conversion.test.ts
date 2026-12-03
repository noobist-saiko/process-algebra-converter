import { describe, expect, it } from "vitest";
import { convertDocument } from "../../src/converters/convert";
import {
  CAPABILITY_MATRIX,
  type CapabilityConstruct,
} from "../../src/converters/capabilities";
import type { ConversionDocument } from "../../src/converters/conversion-model";
import { conversionDocumentFromSyntaxAst } from "../../src/converters/from-syntax-ast";
import { CONVERSION_RULES } from "../../src/converters/rules";
import { parseProgram } from "../../src/language/parser";
import { DIAGRAM_TYPES } from "../../src/shared/types";

describe("conversion rules", () => {
  it("declares the shared core constructs as preserved in every profile", () => {
    const constructs: CapabilityConstruct[] = [
      "interaction",
      "continuation",
      "reference",
      "sequence",
      "alternative",
      "parallel",
      "extension",
    ];

    for (const diagram of DIAGRAM_TYPES) {
      for (const construct of constructs) {
        for (const target of DIAGRAM_TYPES) {
          const supported = construct !== "extension";
          expect(CAPABILITY_MATRIX[diagram][target][construct]).toEqual({
            supported,
            preserves: supported,
          });
        }
      }
    }
    expect(CONVERSION_RULES).toHaveLength(7);
  });

  it("preserves core expression structure and reparses generated target text", () => {
    const parsed = parseProgram("System = i1 . (ref A alt i2) par C\nA = i3");
    expect(parsed.ast).not.toBeNull();

    const result = convertDocument(
      conversionDocumentFromSyntaxAst(parsed.ast!),
      { source: "SD", target: "AD" },
    );

    expect(result.status).toBe("success_with_warnings");
    expect(result.output).toBe("System = i1 . (ref A alt i2) par C\nA = i3");
    expect(result.reparsed).toBe(true);
    expect(result.appliedRules).toContain("core.parallel.preserve");
    expect(result.diagnostics.map(({ code }) => code)).toEqual([
      "CONVERSION_COMPLETENESS_UNCHECKED",
      "CONVERSION_REFERENCE_UNCHECKED",
      "CONVERSION_CONTINUATION_UNCHECKED",
    ]);
  });

  it("preserves known unresolved information while converting incomplete input", () => {
    const document: ConversionDocument = {
      completeness: "incomplete",
      equations: [
        {
          name: "System",
          expression: {
            kind: "sequence",
            elements: [
              {
                kind: "reference",
                target: "Missing",
                resolution: "unresolved",
              },
              { kind: "continuation", resolution: "unresolved" },
            ],
          },
        },
      ],
    };

    const result = convertDocument(document, { source: "AD", target: "SMD" });

    expect(result.status).toBe("success_with_warnings");
    expect(result.output).toBe("System = ref Missing . C");
    expect(result.reparsed).toBe(true);
    expect(result.diagnostics.map(({ code }) => code)).toEqual([
      "CONVERSION_INCOMPLETE_SOURCE",
      "CONVERSION_UNRESOLVED_REFERENCE",
      "CONVERSION_UNRESOLVED_CONTINUATION",
    ]);
  });

  it("does not emit output when the semantic provider reports an error", () => {
    const result = convertDocument(
      {
        completeness: "complete",
        equations: [
          {
            name: "System",
            expression: { kind: "interaction", name: "i1" },
          },
        ],
        diagnostics: [
          {
            code: "SEMANTIC_DUPLICATE_EQUATION",
            severity: "error",
            message: "Equation name is duplicated.",
          },
        ],
      },
      { source: "SD", target: "AD" },
    );

    expect(result.status).toBe("unsupported");
    expect(result.output).toBeNull();
    expect(result.reparsed).toBe(false);
  });

  it.each([
    ["AD", "SMD"],
    ["SMD", "AD"],
  ] as const)(
    "reports %s-specific constructs as unsupported when converting to %s",
    (source, target) => {
      const result = convertDocument(
        {
          equations: [
            {
              name: "System",
              expression: {
                kind: "extension",
                construct: `${source}-specific-region`,
                sourceForm: source,
              },
            },
          ],
        },
        { source, target },
      );

      expect(result.status).toBe("unsupported");
      expect(result.output).toBeNull();
      expect(result.reparsed).toBe(false);
      expect(result.diagnostics.find(({ code }) => code === "CONVERSION_UNSUPPORTED_CONSTRUCT")).toMatchObject({
        code: "CONVERSION_UNSUPPORTED_CONSTRUCT",
        message: expect.stringContaining(`${source}-specific-region`),
      });
    },
  );
});
