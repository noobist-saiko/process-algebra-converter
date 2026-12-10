# Conversion Rules

Record each conversion rule using this template:

## RULE-ID: Short name

- Source form:
- Target form:
- Source construct:
- Preconditions:
- IR transformation:
- Behavior-preservation argument:
- Generated representation:
- Warnings or limitations:
- Test cases:

No rule may silently remove unsupported behavior or claim equivalence without evidence.

## Implemented synchronized-parallel rules

### PROVISIONAL-SMD-PAR-TO-AD-FORK-JOIN

- Status: provisional and intentionally limited to SMD source
- Source form: SMD
- Target form: AD
- Source construct: SMD orthogonal parallel completion represented by `A par B`
- Preconditions: the SMD `par` represents orthogonal regions whose enclosing composite completes after all required regions complete; no custom join condition
- IR transformation: render the branches as `fork(A, B) >> join`
- Behavior-preservation argument: the default activity join is AND synchronization, so the transformed process continues only after all forked branches complete
- Generated representation: `fork(A, B) >> join`
- Specification basis: the shared design conversation maps SMD parallel execution to orthogonal regions, AD parallel execution to fork/concurrent flows, and ordinary wait-for-all behavior to orthogonal composite completion versus an AD AND join
- Warnings or limitations: this is not claimed for SD `par` or AD `par`; those source profiles preserve `par` until their official semantics are confirmed. Conditional joins and independent continuation are not inferred
- Test cases: SMD→AD transforms and reparses; SD→AD and AD→AD preserve `par`

### AD-DEFAULT-FORK-JOIN-TO-SMD

- Source form: AD
- Target form: SMD
- Source construct: an adjacent `fork(...) >> join` pair in one continuation chain
- Preconditions: `join` has the default all-branches condition and immediately follows its fork
- IR transformation: replace the pair with `par`
- Behavior-preservation argument: completion of the SMD orthogonal composite state provides the same ordinary AND synchronization
- Generated representation: `A par B`
- Warnings or limitations: standalone, non-adjacent, nested-association, and conditional joins remain unsupported
- Test cases: AD default fork/join to SMD orthogonal completion and unpaired-fork rejection

## Provisional capability matrix

The parser contract now identifies the shared core plus `>>`, `fork(...)`, and
default `join`. The converter preserves shared interactions, references,
continuations, sequences, and alternatives structurally, and applies the two
documented synchronized-parallel transformations. The pairwise capability table
and registry live in `src/converters/`.

| Source → target | Shared core nodes | Extension nodes |
| --- | --- | --- |
| SD → SD / SMD | Preserve and re-parse | Unsupported |
| SD → AD | Preserve shared core, including `par` | Extensions unsupported |
| SMD → AD | Provisionally render orthogonal-completion `par` as default `fork/join` | Other extensions unsupported |
| AD → AD | Preserve shared core, including `par`, plus native default `fork/join` | Other extensions unsupported |
| SMD → SMD | Preserve shared core and explicit fork/join notation | Other extensions unsupported |
| AD → SMD | Preserve shared core; lower adjacent default `fork/join` to `par` | Other or ambiguous joins unsupported |
| AD / SMD → SD | Preserve shared core | Fork/join and other extensions unsupported |

These rules preserve common syntax and do not establish that diagram-specific
semantics are equivalent. The official grammar and target-specific behavior
rules are still required.

## Converter input contract implemented by Member B

`src/converters/conversion-model.ts` defines the consumer-facing input expected
by the converter. Member B's `provideConversionDocument` adapts the Common
Semantic IR to this contract, including each equation's process tree, system
completeness, reference and continuation resolution, and semantic diagnostics.
Unknown resolution is reserved for callers that have not run semantic analysis;
the application workflow uses the semantic provider by default.
