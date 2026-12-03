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

## Provisional shared-core matrix

The current parser contract only identifies shared core algebra. For each source
and target profile, the converter preserves interactions, references,
continuations, sequences, alternatives, and parallel composition structurally.
The pairwise capability table and registry live in `src/converters/`.

| Source → target | Shared core nodes | Extension nodes |
| --- | --- | --- |
| SD → SD / SMD / AD | Preserve and re-parse | Unsupported |
| SMD → SD / SMD / AD | Preserve and re-parse | Unsupported |
| AD → SD / SMD / AD | Preserve and re-parse | Unsupported |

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
