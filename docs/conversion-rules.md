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

### Simple closed parallel to AD fork and join

- Source form: SMD or SD
- Target form: AD
- Source construct: simple closed parallel represented by `A par B`
- Preconditions: every branch has an explicit continuation (`C` or `©`) along
  each path, including through supported named references. The check is
  structural and does not evaluate guards or infer continuation from termination.
- IR transformation: render the branches as `fork(A, B) >> join`
- Synchronization: all forked branches must complete before the shared suffix
  starts. The suffix is emitted once.
- Warnings or limitations: reject nested concurrency, terminal branches,
  unresolved or recursive references, and unsupported branch constructs.
  AD → AD preserves the input parallel notation.

### AD default fork and join to SMD or SD

- Source form: AD
- Target form: SMD or SD
- Source construct: an adjacent `fork(...) >> join` pair in one continuation chain
- Preconditions: the same simple closed branch check applies. The default join
  must immediately follow its fork.
- IR transformation: render the pair as a grouped parallel block. SMD uses
  orthogonal completion and SD uses a parallel fragment. The common continuation
  follows the block once, as in `((i1 . C) par (i2 . C)) >> (i3 . C)`.
- Warnings or limitations: standalone, non-adjacent, nested-association, and
  conditional joins remain unsupported.

## Conversion capabilities

Shared interactions, references, continuations, sequences, and alternatives
are preserved structurally. The table describes the supported parallel cases.
Other extension nodes have no conversion rule.

| Source → target | Parallel handling |
| --- | --- |
| SMD or SD → AD | Convert closed `par` to default `fork/join` |
| AD → SMD or SD | Convert adjacent default `fork/join` with closed branches to grouped `par` |
| SMD ↔ SD | Preserve `par` and its grouping |
| AD → AD | Preserve `par` and native default `fork/join` |

The workflow tests cover the six directed conversions and round trips through
AD. Output is re-parsed by the common parser.

## Converter input contract implemented by Member B

`src/converters/conversion-model.ts` defines the consumer-facing input expected
by the converter. Member B's `provideConversionDocument` adapts the Common
Semantic IR to this contract, including each equation's process tree, system
completeness, reference and continuation resolution, and semantic diagnostics.
Unknown resolution is reserved for callers that have not run semantic analysis;
the application workflow uses the semantic provider by default.
