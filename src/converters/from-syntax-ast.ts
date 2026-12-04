import type {
  ExpressionNode,
  ProgramNode,
} from "../language/ast";
import type { ConversionDocument, ProcessNode } from "./conversion-model";

function toProcessNode(node: ExpressionNode): ProcessNode {
  switch (node.kind) {
    case "Interaction":
      return { kind: "interaction", name: node.name };
    case "Continuation":
      return { kind: "continuation", resolution: "unknown" };
    case "Reference":
      return {
        kind: "reference",
        target: node.target,
        resolution: "unknown",
      };
    case "Sequence":
      return { kind: "sequence", elements: node.elements.map(toProcessNode) };
    case "ContinuationChain":
      return {
        kind: "continuation_chain",
        elements: node.elements.map(toProcessNode),
      };
    case "Alternative":
      return { kind: "alternative", branches: node.branches.map(toProcessNode) };
    case "Parallel":
      return { kind: "parallel", branches: node.branches.map(toProcessNode) };
    case "Fork":
      return { kind: "fork", branches: node.branches.map(toProcessNode) };
    case "Join":
      return { kind: "join" };
    case "Parenthesized":
      return toProcessNode(node.expression);
  }
}

/** Temporary syntax adapter. Member B should replace it with semantic IR output. */
export function conversionDocumentFromSyntaxAst(
  ast: ProgramNode,
): ConversionDocument {
  return {
    completeness: "unknown",
    equations: ast.equations.map((equation) => ({
      name: equation.name,
      expression: toProcessNode(equation.expression),
    })),
  };
}
