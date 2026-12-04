# Group Final Report

## Assignment
# Student Group Assignment: Process Algebra Parser and Converter

## Objective

Build a browser-based application that reads, validates, and converts process algebra equations between Sequence Diagram (SD), State Machine Diagram (SMD), and Activity Diagram (AD) forms.

The application produces process algebra equations and diagnostics. It does not draw UML diagrams.

## Required capabilities

1. Accept direct text editing and text-file import.
2. Parse multiple equations into an Abstract Syntax Tree.
3. Build a reference table connecting `ref A` to equation `A`.
4. Distinguish three outcomes:
   - Valid and complete
   - Valid but incomplete
   - Syntax error
5. Permit conversion of incomplete systems while preserving unresolved information.
6. Report useful syntax errors with the equation, line, column, problem, and expected input.
7. Convert behavior among SD-, SMD-, and AD-compatible forms using structural transformations rather than string replacement.
8. Preserve references, continuations, concurrency, guards, and trace classifications where applicable.
9. Clearly report unsupported or incomplete conversions.
10. Re-parse generated output to verify that it is syntactically valid for the target form.

## Required tests

- Valid single equation
- Multiple referenced equations
- Missing parenthesis or operand
- Undefined reference
- Unresolved top-level continuation
- Nested `alt`, `par`, and regions
- AD-specific construct converted to SMD
- SMD-specific construct converted to AD
- Generated conversion output parsed again

## Design constraint

Use one parser and one common semantic representation, followed by target-specific transformation and output procedures. Do not build three unrelated converters.


## Result
Canonical main now contains the integrated browser application, provisional lexer/parser and AST, Common Semantic IR with reference/completeness/recursion analysis, precedence-aware generation, shared-core SD/SMD/AD structural conversion, semantic diagnostics, and the reviewed Object.prototype collision fixes. Type checking, 34 automated tests, and the production build pass.

## Canonical Commit
ff266a131e06decbdccda5710ea5dcdd6c25b4b7

## Important Changes
- C-P17-7bc140c278: Implement provisional lexer, AST, parser, diagnostics, and tests for core process algebra syntax (P17)
- C-P31-cbe346fbe8: Implement shared-core converter and browser workflow with explicit B-facing IR contract (P31)
- C-P22-f8d4a06b79: Implement Common Semantic IR, reference/completeness/recursion analyzer, continuation rule, semantic diagnostics, ConversionDocument adapter, precedence-aware equation generator, and tests (P22)
- C-P31-3291dddb9f: Wire B semantic analyzer into the C application and UI workflow (P31)
- C-P22-d02868c068: Fix Object.prototype key collision in referenceTable.definitions and add regression test (P22)
- C-P17-f2f71b0a3f: Fix lexer keyword lookup for Object.prototype-named identifiers and add regression coverage (P17)

## Validation
Automated checks passed. Evidence: E-20261204T071349Z-P17-3c01aa39a3.
- ["C:\\Users\\User\\.codex\\visualizations\\2026\\11\\27\\01a21baa-ec44-7643-9394-0a63cba484df\\process-algebra-converter\\.venv-groupctl\\Scripts\\python.exe", "scripts/install_node_dependencies.py"]
- ["node", "node_modules/typescript/bin/tsc", "-b", "--pretty", "false"]
- ["node", "node_modules/vitest/vitest.mjs", "run"]
- ["node", "node_modules/vite/bin/vite.js", "build"]
- Review E-20261202T125337Z-P31-e48752f557: accept_with_changes — Reviewed the published lexer, AST, parser, diagnostics, docs, and tests. Accept the provisional core as a usable dependency for C; the official course grammar is still required before claiming full grammar coverage.
- Review E-20261203T102137Z-P22-5a84416b30: accept_with_changes — Reviewed C-P31-cbe346fbe8 converter, conversion-model.ts contract, workflow, UI, docs, and tests. Accept the shared-core converter and ConversionDocument contract as a solid dependency for Member B; follow-up work is still needed for target-specific rules once the official grammar is confirmed, wiring B's semantic provider into analyzeSource/App.tsx, and UI tests.
- Review E-20261203T135847Z-P17-ca4cc90ebb: accept_with_changes — Core Semantic IR, analyzer, adapter, recursion handling, precedence-aware generator, and reparse flow are coherent and pass isolated validation; one legal-identifier edge case in the public reference table needs correction.
- Review E-20261204T035547Z-P17-238ca62bcd: accept — The requested reference-table fix is correct: definitions now use a null-prototype dictionary with own-property checks, and the regression test covers constructor, toString, and __proto__. Exact-commit validation passes.
- Review E-20261204T053126Z-P31-514cba0fa5: accept — Inspected the exact lexer change against the previously reviewed language core. Object.hasOwn prevents inherited Object.prototype properties from being mistaken for keyword token types; regression coverage verifies constructor, toString, and __proto__ remain identifiers. No interface change or semantic issue found.
- Review E-20261204T064853Z-P22-e090839b26: accept — Inspected C-P31-3291dddb9f and ran isolated validation. Accept the wiring of Member B's provideConversionDocument into workflow.ts, App.tsx, docs, and workflow tests: complete/incomplete states and semantic diagnostics propagate cleanly, and all 7 test files (32 tests), typecheck, and build pass.

## Known Limitations
The official course grammar has not been provided; identifier rules, line boundaries, precedence, continuation semantics, and advanced constructs remain explicitly provisional.
Diagram-specific AD, SMD, and SD extension constructs and equivalence transformations are not implemented; unsupported extensions are reported explicitly rather than converted.
The React browser UI is built successfully and its application workflow is unit-tested, but no browser-level end-to-end UI automation or recorded manual UI evidence is included.

## Unincorporated Changes

## Contributors
- P17
- P22
- P31
