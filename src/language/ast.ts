import type { SourceSpan } from "../shared/types";

interface AstNodeBase {
  kind: string;
  span: SourceSpan;
}

export interface ProgramNode extends AstNodeBase {
  kind: "Program";
  equations: EquationNode[];
}

export interface EquationNode extends AstNodeBase {
  kind: "Equation";
  name: string;
  nameSpan: SourceSpan;
  expression: ExpressionNode;
}

export interface InteractionNode extends AstNodeBase {
  kind: "Interaction";
  name: string;
}

export interface ContinuationNode extends AstNodeBase {
  kind: "Continuation";
}

export interface ReferenceNode extends AstNodeBase {
  kind: "Reference";
  target: string;
  targetSpan: SourceSpan;
}

export interface SequenceNode extends AstNodeBase {
  kind: "Sequence";
  elements: ExpressionNode[];
}

/** SD weak sequencing: ordering is constrained per participating lifeline. */
export interface WeakSequenceNode extends AstNodeBase {
  kind: "WeakSequence";
  interactions: InteractionNode[];
}

export interface ContinuationChainNode extends AstNodeBase {
  kind: "ContinuationChain";
  elements: ExpressionNode[];
}

export interface AlternativeNode extends AstNodeBase {
  kind: "Alternative";
  branches: ExpressionNode[];
}

export interface ParallelNode extends AstNodeBase {
  kind: "Parallel";
  branches: ExpressionNode[];
}

export interface ForkNode extends AstNodeBase {
  kind: "Fork";
  branches: ExpressionNode[];
}

export interface JoinNode extends AstNodeBase {
  kind: "Join";
}

export interface ParenthesizedNode extends AstNodeBase {
  kind: "Parenthesized";
  expression: ExpressionNode;
}

export type RegionAttribute =
  | { kind: "name"; value: string; span: SourceSpan }
  | { kind: "defer"; events: string[]; span: SourceSpan }
  | { kind: "invariant"; condition: string; span: SourceSpan };

/** SMD composite/region wrapper. A Parallel child denotes orthogonal regions. */
export interface RegionNode extends AstNodeBase {
  kind: "Region";
  attributes: RegionAttribute[];
  expression: ExpressionNode;
}

export interface PseudostateNode extends AstNodeBase {
  kind: "Pseudostate";
  pseudostateType: string;
  branches: ExpressionNode[];
}

export type CombinedFragmentOperator =
  | "opt"
  | "neg"
  | "critical"
  | "break"
  | "assert"
  | "ignore"
  | "consider"
  | "loop";

export interface CombinedFragmentNode extends AstNodeBase {
  kind: "CombinedFragment";
  operator: CombinedFragmentOperator;
  guard?: string;
  interactions?: string[];
  traceClassification?: "negative" | "asserted";
  expression: ExpressionNode;
}

export interface InterruptHandlerNode {
  trigger: string;
  expression: ExpressionNode;
  span: SourceSpan;
}

/** AD interruptible region with explicit interrupt trigger/handler mappings. */
export interface InterruptRegionNode extends AstNodeBase {
  kind: "InterruptRegion";
  handlers: InterruptHandlerNode[];
  body: ExpressionNode;
}

export type ExpressionNode =
  | InteractionNode
  | ContinuationNode
  | ReferenceNode
  | SequenceNode
  | WeakSequenceNode
  | ContinuationChainNode
  | AlternativeNode
  | ParallelNode
  | ForkNode
  | JoinNode
  | RegionNode
  | PseudostateNode
  | CombinedFragmentNode
  | InterruptRegionNode
  | ParenthesizedNode;

