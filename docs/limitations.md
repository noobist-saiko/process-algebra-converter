# Known Limitations

Member B's semantic validator and Common Semantic IR provider are implemented.

Record unsupported constructs and incomplete semantic transformations here. The UI must surface applicable limitations to users instead of presenting approximations as equivalent conversions.

## Current converter limitations

- The first target-specific subset is explicitly provisional: `>>`, default
  `fork/join`, SMD orthogonal-completion `par` to AD default fork/join, and
  adjacent AD default fork/join to SMD orthogonal completion. SD→AD and AD→AD
  preserve `par`; no source-wide equivalence is claimed. Conditional joins,
  ambiguous/non-adjacent join association, and all other SD/SMD/AD extensions
  remain unsupported.
- The parser and adapter now preserve `seq`, composite regions, pseudostates,
  `neg`/`assert`, and interruptible regions as typed extension payloads. The
  converter still reports them as unsupported until Member C registers an
  evidence-backed target rule; no approximation is emitted silently.
- The current assignment explicitly excludes cross-diagram conversion of
  `seq`, `neg`, `assert`, interrupts, conditional joins, advanced events,
  history, and specialized pseudostates. Recognition is retained so these
  requests can fail safely with an unsupported diagnostic.
- Basic guards and quoted pre/post wrapper code are preserved. The complete
  trigger grammar and arbitrary executable-code grammar are not implemented.
- This repository produces validated process-algebra target representations.
  It does not contain the three external professional diagram renderers needed
  to open converted UML diagrams in separate windows; that integration requires
  the unified application and its renderer data contracts.
- Semantic completeness and reference resolution are connected through Member
  B's `provideConversionDocument`. The syntax-only adapter remains available for
  isolated converter use and marks those states as unknown; the application
  workflow does not use it by default.
- Generated output is checked again with the current common parser. Target-
  specific parser profiles are not available yet.
- The shared-core rules preserve structure; they do not claim that diagram-
  specific behavior is equivalent.
