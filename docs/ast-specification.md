# Syntax AST Specification

The syntax AST records what the user wrote. It is intentionally separate from the Common Semantic IR owned by Member B.

## Root nodes

- `Program`: ordered list of equations.
- `Equation`: equation name, name span, expression, and complete source span.

## Expression nodes

- `Interaction`: a non-keyword identifier used as an action or interaction.
- `Continuation`: the reserved identifier `C` when used in an expression.
- `Reference`: `ref` followed by an equation name.
- `Sequence`: two or more expressions joined with `.`.
- `ContinuationChain`: two or more process terms joined with `>>`.
- `Parallel`: two or more expressions joined with `par`.
- `Alternative`: two or more expressions joined with `alt`.
- `Fork`: two or more explicit concurrent branches in `fork(...)`.
- `Join`: the default AND synchronization written as `join`.
- `Parenthesized`: an expression explicitly surrounded by parentheses.
- `WeakSequence`: two or more SD interactions joined with `seq`.
- `Region`: an explicit SMD composite/region wrapper, including its name,
  deferred events, invariant, and enclosed expression. A `Parallel` child
  represents orthogonal regions.
- `Pseudostate`: a named pseudostate type and one or more outgoing expressions.
- `CombinedFragment`: an SD operator, optional guard/interaction list, enclosed
  expression, and an explicit trace classification for `neg`/`assert`.
- `InterruptRegion`: an AD body and explicit trigger-to-handler mappings.

Every node contains a `SourceSpan`. Positions are one-based for line and column, zero-based for absolute offset, and the end position is exclusive.

## Ownership boundary

The parser does not resolve references or decide whether a system is complete. For example, `System = ref Missing` is syntactically valid and produces a `Reference` node. Member B's validator determines that the system is incomplete.

## Interface changes

Adding or changing AST nodes is an interface change. Announce it to Members B and C before publishing because their IR and conversion code may depend on this contract.

## Typed extension adapter contract

The Semantic IR and `ConversionDocument` preserve the specialized nodes as
`extension` nodes with recursively typed payloads. Their stable construct names
are `weak_sequence`, `region`, `pseudostate`, `combined_fragment`, and
`interrupt_region`. This contract preserves source structure only; it does not
claim that a target-specific lowering is behaviorally equivalent.

