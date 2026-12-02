import { parseProgram } from "../language/parser";
import type { Diagnostic, DiagramType } from "../shared/types";
import type { ConversionResult } from "../application/result-types";
import type { ConversionDocument, ProcessNode } from "./conversion-model";
import { findConversionRule } from "./rules";

interface ConvertOptions {
  source: DiagramType;
  target: DiagramType;
}

interface RenderedNode {
  text: string;
  precedence: number;
}

const PRECEDENCE: Record<ProcessNode["kind"], number> = {
  alternative: 1,
  parallel: 2,
  sequence: 3,
  interaction: 4,
  continuation: 4,
  reference: 4,
  extension: 4,
};

function warning(
  code: string,
  message: string,
  equationName?: string,
): Diagnostic {
  return {
    code,
    severity: "warning",
    message,
    ...(equationName ? { equationName } : {}),
  };
}

function renderNode(
  node: ProcessNode,
  options: ConvertOptions,
  equationName: string,
  diagnostics: Diagnostic[],
  appliedRules: Set<string>,
): RenderedNode | null {
  const rule = findConversionRule(options.source, options.target, node.kind);
  if (!rule) {
    diagnostics.push(
      warning(
        "CONVERSION_UNSUPPORTED_CONSTRUCT",
        `Cannot convert ${node.kind === "extension" ? node.construct : node.kind} from ${options.source} to ${options.target}; no conversion rule is registered.`,
        equationName,
      ),
    );
    return null;
  }
  if (rule.action === "unsupported") {
    const sourceMismatch =
      node.kind === "extension" && node.sourceForm !== options.source;
    diagnostics.push(
      warning(
        sourceMismatch
          ? "CONVERSION_SOURCE_MISMATCH"
          : "CONVERSION_UNSUPPORTED_CONSTRUCT",
        sourceMismatch
          ? `Construct ${JSON.stringify(node.construct)} belongs to ${node.sourceForm}, but the selected source form is ${options.source}.`
          : `Cannot convert ${node.kind === "extension" ? node.construct : node.kind} from ${options.source} to ${options.target}; no conversion rule is registered.`,
        equationName,
      ),
    );
    return null;
  }

  appliedRules.add(rule.id);

  switch (node.kind) {
    case "interaction":
      return { text: node.name, precedence: PRECEDENCE.interaction };
    case "continuation":
      if (node.resolution !== "resolved") {
        diagnostics.push(
          warning(
            node.resolution === "unknown"
              ? "CONVERSION_CONTINUATION_UNCHECKED"
              : "CONVERSION_UNRESOLVED_CONTINUATION",
            node.resolution === "unknown"
              ? "Continuation is preserved, but semantic resolution has not been provided."
              : "Unresolved continuation is preserved in the output.",
            equationName,
          ),
        );
      }
      return { text: "C", precedence: PRECEDENCE.continuation };
    case "reference":
      if (node.resolution !== "resolved") {
        diagnostics.push(
          warning(
            node.resolution === "unknown"
              ? "CONVERSION_REFERENCE_UNCHECKED"
              : "CONVERSION_UNRESOLVED_REFERENCE",
            node.resolution === "unknown"
              ? `Reference to ${JSON.stringify(node.target)} is preserved, but semantic resolution has not been provided.`
              : `Unresolved reference to ${JSON.stringify(node.target)} is preserved in the output.`,
            equationName,
          ),
        );
      }
      return { text: `ref ${node.target}`, precedence: PRECEDENCE.reference };
    case "extension":
      return null;
    case "sequence":
      return renderComposite(
        node.elements,
        ".",
        PRECEDENCE.sequence,
        options,
        equationName,
        diagnostics,
        appliedRules,
      );
    case "alternative":
      return renderComposite(
        node.branches,
        "alt",
        PRECEDENCE.alternative,
        options,
        equationName,
        diagnostics,
        appliedRules,
      );
    case "parallel":
      return renderComposite(
        node.branches,
        "par",
        PRECEDENCE.parallel,
        options,
        equationName,
        diagnostics,
        appliedRules,
      );
  }
}

function renderComposite(
  children: ProcessNode[],
  operator: "." | "alt" | "par",
  precedence: number,
  options: ConvertOptions,
  equationName: string,
  diagnostics: Diagnostic[],
  appliedRules: Set<string>,
): RenderedNode | null {
  const rendered = children.map((child) =>
    renderNode(child, options, equationName, diagnostics, appliedRules),
  );
  if (rendered.some((child) => child === null)) return null;

  const text = (rendered as RenderedNode[])
    .map((child) =>
      child.precedence < precedence ? `(${child.text})` : child.text,
    )
    .join(` ${operator} `);
  return { text, precedence };
}

export function convertDocument(
  document: ConversionDocument,
  options: ConvertOptions,
): ConversionResult {
  const diagnostics = [...(document.diagnostics ?? [])];
  if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return {
      status: "unsupported",
      target: options.target,
      output: null,
      diagnostics,
      appliedRules: [],
      reparsed: false,
    };
  }
  const appliedRules = new Set<string>();
  const outputEquations: string[] = [];
  let unsupported = false;

  if (document.equations.length === 0) {
    return {
      status: "unsupported",
      target: options.target,
      output: null,
      diagnostics: [
        ...diagnostics,
        warning("CONVERSION_EMPTY_DOCUMENT", "There are no equations to convert."),
      ],
      appliedRules: [],
      reparsed: false,
    };
  }

  if (document.completeness === "incomplete") {
    diagnostics.push(
      warning(
        "CONVERSION_INCOMPLETE_SOURCE",
        "The source system is incomplete; conversion preserves unresolved information.",
      ),
    );
  } else if (document.completeness !== "complete") {
    diagnostics.push({
      code: "CONVERSION_COMPLETENESS_UNCHECKED",
      severity: "information",
      message:
        "Semantic completeness has not been provided; conversion preserves references and continuations without resolving them.",
    });
  }

  for (const equation of document.equations) {
    const expression = renderNode(
      equation.expression,
      options,
      equation.name,
      diagnostics,
      appliedRules,
    );
    if (!expression) {
      unsupported = true;
      continue;
    }
    outputEquations.push(`${equation.name} = ${expression.text}`);
  }

  if (unsupported || outputEquations.length !== document.equations.length) {
    return {
      status: "unsupported",
      target: options.target,
      output: null,
      diagnostics,
      appliedRules: [...appliedRules],
      reparsed: false,
    };
  }

  const output = outputEquations.join("\n");
  const parsed = parseProgram(output);
  if (!parsed.ast || parsed.diagnostics.length > 0) {
    diagnostics.push(
      ...parsed.diagnostics.map((diagnostic) => ({
        ...diagnostic,
        code: `CONVERSION_REPARSE_${diagnostic.code}`,
        message: `Generated ${options.target} output failed syntax validation: ${diagnostic.message}`,
      })),
    );
    return {
      status: "unsupported",
      target: options.target,
      output: null,
      diagnostics,
      appliedRules: [...appliedRules],
      reparsed: false,
    };
  }

  return {
    status: diagnostics.some(
      (diagnostic) => diagnostic.severity !== "information",
    )
      ? "success_with_warnings"
      : "success",
    target: options.target,
    output,
    diagnostics,
    appliedRules: [...appliedRules],
    reparsed: true,
  };
}
