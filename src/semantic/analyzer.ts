import type { ExpressionNode, ProgramNode } from "../language/ast";
import type { Diagnostic } from "../shared/types";
import {
  SEMANTIC_DIAGNOSTIC_CODES,
  semanticError,
  semanticInfo,
  semanticWarning,
} from "../diagnostics/semantic-diagnostics";
import type {
  CompletenessStatus,
  RecursionInfo,
  ReferenceEntry,
  SemanticEquation,
  SemanticExpr,
  SemanticProgram,
  SemanticResolution,
} from "./ir";

function collectReferenceTargets(
  node: ExpressionNode,
  targets: Set<string>,
): void {
  switch (node.kind) {
    case "Interaction":
    case "Continuation":
    case "Terminal":
    case "Join":
      return;
    case "AugmentedInteraction":
      // behavior[ref X] is a reference to equation X, just like `ref X`.
      if (node.metadata.behavior.reference !== undefined) {
        targets.add(node.metadata.behavior.reference);
      }
      return;
    case "Reference":
      targets.add(node.target);
      return;
    case "Sequence":
    case "ContinuationChain":
      for (const element of node.elements) {
        collectReferenceTargets(element, targets);
      }
      return;
    case "WeakSequence":
      for (const interaction of node.interactions) {
        collectReferenceTargets(interaction, targets);
      }
      return;
    case "Alternative":
    case "Parallel":
    case "Fork":
      for (const branch of node.branches) {
        collectReferenceTargets(branch, targets);
      }
      return;
    case "Parenthesized":
      collectReferenceTargets(node.expression, targets);
      return;
    case "Region":
    case "CombinedFragment":
      collectReferenceTargets(node.expression, targets);
      return;
    case "Pseudostate":
      for (const branch of node.branches) {
        collectReferenceTargets(branch, targets);
      }
      return;
    case "InterruptRegion":
      collectReferenceTargets(node.body, targets);
      for (const handler of node.handlers) {
        collectReferenceTargets(handler.expression, targets);
      }
  }
}

/**
 * Continuation (`C`) resolution rule:
 * - The first equation in the program is the top-level entry equation and has no
 *   enclosing caller, so any `C` appearing in it is marked `unresolved`.
 * - Any subsequent equation `E` has a caller context if at least one other
 *   equation references `E` via `ref E`. In that case `C` inside `E` is
 *   `resolved`; otherwise it is `unresolved`.
 */
function resolveContinuationState(
  equationIndex: number,
  equationName: string,
  referencedByOther: ReadonlySet<string>,
): SemanticResolution {
  if (equationIndex === 0) {
    return "unresolved";
  }
  return referencedByOther.has(equationName) ? "resolved" : "unresolved";
}

function detectRecursion(
  equationOrder: readonly string[],
  edges: ReadonlyMap<string, ReadonlySet<string>>,
): RecursionInfo {
  // 0 = unvisited, 1 = visiting (on current DFS path), 2 = finished
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const seenCycleKeys = new Set<string>();
  const recursiveSet = new Set<string>();

  function visit(name: string): void {
    state.set(name, 1);
    stack.push(name);

    const neighbors = edges.get(name);
    if (neighbors) {
      for (const next of neighbors) {
        if (!edges.has(next)) {
          continue;
        }
        const nextState = state.get(next) ?? 0;
        if (nextState === 0) {
          visit(next);
        } else if (nextState === 1) {
          const cycleStart = stack.indexOf(next);
          if (cycleStart !== -1) {
            const cycle = [...stack.slice(cycleStart), next];
            const key = cycle.join("->");
            if (!seenCycleKeys.has(key)) {
              seenCycleKeys.add(key);
              cycles.push(cycle);
            }
            for (const member of cycle) {
              recursiveSet.add(member);
            }
          }
        }
      }
    }

    stack.pop();
    state.set(name, 2);
  }

  for (const name of equationOrder) {
    if ((state.get(name) ?? 0) === 0) {
      visit(name);
    }
  }

  return {
    recursiveEquations: equationOrder.filter((name) => recursiveSet.has(name)),
    cycles,
  };
}

/**
 * Converts a parsed Syntax AST into the Common Semantic IR, builds the
 * reference table, detects recursive cycles safely, and reports semantic errors
 * and completeness warnings without stopping conversion on incomplete systems.
 */
export function analyzeProgram(program: ProgramNode): SemanticProgram {
  const diagnostics: Diagnostic[] = [];
  const definitions = Object.create(null) as Record<string, SemanticEquation>;
  const definedNames = new Set<string>();
  const equationOrder: string[] = [];
  const edges = new Map<string, Set<string>>();
  const referencedByOther = new Set<string>();

  if (program.equations.length === 0) {
    diagnostics.push(
      semanticError(
        SEMANTIC_DIAGNOSTIC_CODES.emptyProgram,
        "Program contains no equations to analyze.",
        { span: program.span },
      ),
    );
    return {
      equations: [],
      referenceTable: {
        definitions,
        references: [],
        unresolvedTargets: [],
      },
      recursion: {
        recursiveEquations: [],
        cycles: [],
      },
      completeness: "incomplete",
      status: "valid_incomplete",
      diagnostics,
    };
  }

  for (const equation of program.equations) {
    if (definedNames.has(equation.name)) {
      diagnostics.push(
        semanticError(
          SEMANTIC_DIAGNOSTIC_CODES.duplicateEquation,
          `Equation '${equation.name}' is defined more than once.`,
          { equationName: equation.name, span: equation.nameSpan },
        ),
      );
      continue;
    }

    definedNames.add(equation.name);
    equationOrder.push(equation.name);
    const targets = new Set<string>();
    collectReferenceTargets(equation.expression, targets);
    edges.set(equation.name, targets);
  }

  for (const [sourceEquation, targets] of edges) {
    for (const target of targets) {
      if (target !== sourceEquation && definedNames.has(target)) {
        referencedByOther.add(target);
      }
    }
  }

  const references: ReferenceEntry[] = [];
  const unresolvedTargets: string[] = [];
  const unresolvedTargetSet = new Set<string>();
  let hasUnresolvedContinuation = false;

  function recordReference(
    target: string,
    equationName: string,
    span: ReferenceEntry["span"],
    sourceText: string,
  ): boolean {
    const defined = definedNames.has(target);
    references.push({ target, fromEquation: equationName, defined, span });
    if (!defined) {
      if (!unresolvedTargetSet.has(target)) {
        unresolvedTargetSet.add(target);
        unresolvedTargets.push(target);
      }
      diagnostics.push(
        semanticWarning(
          SEMANTIC_DIAGNOSTIC_CODES.undefinedReference,
          `Reference '${sourceText}' in equation '${equationName}' does not match any defined equation.`,
          { equationName, span },
        ),
      );
    }
    return defined;
  }

  function convertExpression(
    node: ExpressionNode,
    equationName: string,
    continuationResolution: SemanticResolution,
  ): SemanticExpr {
    switch (node.kind) {
      case "Interaction":
        return { kind: "interaction", name: node.name, span: node.span };
      case "AugmentedInteraction":
        if (node.metadata.behavior.reference !== undefined) {
          recordReference(
            node.metadata.behavior.reference,
            equationName,
            node.span,
            `behavior[ref ${node.metadata.behavior.reference}]`,
          );
        }
        return {
          kind: "interaction",
          name: node.name,
          metadata: node.metadata,
          span: node.span,
        };
      case "Continuation":
        if (continuationResolution === "unresolved") {
          hasUnresolvedContinuation = true;
          diagnostics.push(
            semanticWarning(
              SEMANTIC_DIAGNOSTIC_CODES.unresolvedContinuation,
              `Continuation '${node.marker ?? "C"}' in equation '${equationName}' has no enclosing caller context.`,
              { equationName, span: node.span },
            ),
          );
        }
        return {
          kind: "continuation",
          marker: node.marker ?? "C",
          resolution: continuationResolution,
          span: node.span,
        };
      case "Terminal":
        return { kind: "terminal", marker: node.marker, span: node.span };
      case "Reference": {
        const defined = recordReference(
          node.target,
          equationName,
          node.targetSpan,
          `ref ${node.target}`,
        );
        return {
          kind: "reference",
          target: node.target,
          resolution: defined ? "resolved" : "unresolved",
          ...(defined ? { targetEquation: node.target } : {}),
          span: node.span,
        };
      }
      case "Sequence":
        return {
          kind: "sequence",
          elements: node.elements.map((element) =>
            convertExpression(element, equationName, continuationResolution),
          ),
          span: node.span,
        };
      case "WeakSequence":
        return {
          kind: "extension",
          construct: "weak_sequence",
          sourceForm: "SD",
          payload: {
            construct: "weak_sequence",
            interactions: node.interactions.map((interaction) =>
              convertExpression(interaction, equationName, continuationResolution),
            ),
          },
          span: node.span,
        };
      case "ContinuationChain":
        return {
          kind: "continuation_chain",
          elements: node.elements.map((element) =>
            convertExpression(element, equationName, continuationResolution),
          ),
          span: node.span,
        };
      case "Alternative":
        return {
          kind: "alternative",
          branches: node.branches.map((branch) =>
            convertExpression(branch, equationName, continuationResolution),
          ),
          span: node.span,
        };
      case "Parallel":
        return {
          kind: "parallel",
          branches: node.branches.map((branch) =>
            convertExpression(branch, equationName, continuationResolution),
          ),
          span: node.span,
        };
      case "Fork":
        return {
          kind: "fork",
          branches: node.branches.map((branch) =>
            convertExpression(branch, equationName, continuationResolution),
          ),
          span: node.span,
        };
      case "Join":
        return { kind: "join", span: node.span };
      case "Region":
        return {
          kind: "region",
          attributes: node.attributes.map((attribute) => {
            switch (attribute.kind) {
              case "name":
                return { kind: "name" as const, value: attribute.value };
              case "defer":
                return { kind: "defer" as const, events: attribute.events };
              case "invariant":
                return { kind: "invariant" as const, condition: attribute.condition };
            }
          }),
          expression: convertExpression(
            node.expression,
            equationName,
            continuationResolution,
          ),
          span: node.span,
        };
      case "Pseudostate":
        return {
          kind: "extension",
          construct: "pseudostate",
          sourceForm: "SMD",
          payload: {
            construct: "pseudostate",
            pseudostateType: node.pseudostateType,
            branches: node.branches.map((branch) =>
              convertExpression(branch, equationName, continuationResolution),
            ),
          },
          span: node.span,
        };
      case "CombinedFragment":
        return {
          kind: "extension",
          construct: "combined_fragment",
          sourceForm: "SD",
          payload: {
            construct: "combined_fragment",
            operator: node.operator,
            ...(node.guard !== undefined ? { guard: node.guard } : {}),
            ...(node.interactions !== undefined ? { interactions: node.interactions } : {}),
            ...(node.traceClassification !== undefined
              ? { traceClassification: node.traceClassification }
              : {}),
            expression: convertExpression(node.expression, equationName, continuationResolution),
          },
          span: node.span,
        };
      case "InterruptRegion":
        return {
          kind: "extension",
          construct: "interrupt_region",
          sourceForm: "AD",
          payload: {
            construct: "interrupt_region",
            handlers: node.handlers.map((handler) => ({
              trigger: handler.trigger,
              expression: convertExpression(handler.expression, equationName, continuationResolution),
            })),
            body: convertExpression(node.body, equationName, continuationResolution),
          },
          span: node.span,
        };
      case "Parenthesized":
        // Parentheses are syntax-only wrappers; precedence is restored during generation.
        return convertExpression(
          node.expression,
          equationName,
          continuationResolution,
        );
    }
  }

  const equations: SemanticEquation[] = program.equations.map(
    (equation, index) => {
      const continuationResolution = resolveContinuationState(
        index,
        equation.name,
        referencedByOther,
      );
      const semanticEquation: SemanticEquation = {
        name: equation.name,
        nameSpan: equation.nameSpan,
        span: equation.span,
        expression: convertExpression(
          equation.expression,
          equation.name,
          continuationResolution,
        ),
        isEntry: index === 0,
      };
      if (!Object.hasOwn(definitions, equation.name)) {
        definitions[equation.name] = semanticEquation;
      }
      return semanticEquation;
    },
  );

  const recursion = detectRecursion(equationOrder, edges);
  for (const cycle of recursion.cycles) {
    diagnostics.push(
      semanticInfo(
        SEMANTIC_DIAGNOSTIC_CODES.recursiveReference,
        `Recursive reference cycle detected and handled safely: ${cycle.join(" -> ")}.`,
        { equationName: cycle[0] },
      ),
    );
  }

  const hasErrors = diagnostics.some((item) => item.severity === "error");
  const isIncomplete =
    hasErrors || unresolvedTargets.length > 0 || hasUnresolvedContinuation;
  const completeness: CompletenessStatus = isIncomplete
    ? "incomplete"
    : "complete";

  return {
    equations,
    ...(equations[0] ? { entryEquation: equations[0].name } : {}),
    referenceTable: {
      definitions,
      references,
      unresolvedTargets,
    },
    recursion,
    completeness,
    status: completeness === "complete" ? "valid_complete" : "valid_incomplete",
    diagnostics,
  };
}
