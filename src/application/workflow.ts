import { parseProgram } from "../language/parser";
import type { DiagramType, Diagnostic } from "../shared/types";
import { convertDocument } from "../converters/convert";
import {
  conversionDocumentFromSyntaxAst,
} from "../converters/from-syntax-ast";
import type { ConversionDocument } from "../converters/conversion-model";
import type { AnalysisResult, ConversionResult } from "./result-types";

export type ConversionDocumentProvider = (
  ast: NonNullable<AnalysisResult["ast"]>,
) => ConversionDocument;

/**
 * Checks syntax only. Completeness and reference resolution are owned by
 * Member B and must be reported as not checked until a semantic provider exists.
 */
export function analyzeSource(source: string): AnalysisResult {
  const parsed = parseProgram(source);
  if (!parsed.ast || parsed.diagnostics.length > 0) {
    return {
      status: "syntax_error",
      syntaxValid: false,
      diagnostics: parsed.diagnostics,
    };
  }

  return {
    status: "not_checked",
    syntaxValid: true,
    ast: parsed.ast,
    diagnostics: [
      {
        code: "SEMANTIC_ANALYSIS_PENDING",
        severity: "information",
        message:
          "Syntax is valid. Reference resolution and completeness are not checked until Member B's semantic analyzer is connected.",
      },
    ],
  };
}

export function convertSource(
  source: string,
  sourceType: DiagramType,
  target: DiagramType,
  provideDocument: ConversionDocumentProvider = conversionDocumentFromSyntaxAst,
): ConversionResult {
  const analysis = analyzeSource(source);
  if (!analysis.ast) {
    return {
      status: "syntax_error",
      target,
      output: null,
      diagnostics: analysis.diagnostics,
      appliedRules: [],
      reparsed: false,
    };
  }

  const document = provideDocument(analysis.ast);
  const conversion = convertDocument(document, {
    source: sourceType,
    target,
  });
  const analysisNotes = analysis.diagnostics.filter(
    (diagnostic: Diagnostic) => diagnostic.severity === "information",
  );

  return {
    ...conversion,
    diagnostics: [...analysisNotes, ...conversion.diagnostics],
  };
}
