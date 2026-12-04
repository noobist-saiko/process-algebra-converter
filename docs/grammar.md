# Process Algebra Grammar

> Status: the shared-conversation grammar for the specialized subset below is
> implemented. Target-specific lowering semantics remain provisional and must
> still report unsupported cases honestly.

The initial parser implements only the constructs explicitly demonstrated by the current assignment. This is a replaceable baseline, not a claim that the full course grammar has been recovered.

## Provisional lexical rules

- Identifiers begin with an ASCII letter or underscore and continue with ASCII letters, digits, or underscores.
- `alt`, `par`, `seq`, `ref`, `fork`, `join`, `pseudo`, `neg`, `assert`,
  `interrupt`, `defer`, and `invariant` are case-sensitive reserved keywords.
- `C` is a continuation when it appears as a primary expression.
- Each equation currently occupies one logical line.
- Spaces, tabs, and blank lines are ignored outside tokens.
- Comments and Unicode identifiers are not defined until the official grammar confirms them.

## Implemented grammar

```ebnf
program       = { newline }, equation, { newline, { newline }, equation }, { newline } ;
equation      = identifier, "=", expression ;
expression    = continuation-chain ;
continuation-chain = alternative, { ">>", alternative } ;
alternative   = parallel, { "alt", parallel } ;
parallel      = sequence, { "par", sequence } ;
sequence      = primary, { ".", primary } ;
weak-sequence = interaction, "seq", interaction, { "seq", interaction } ;
primary       = identifier
              | "C"
              | "ref", identifier
              | "fork", "(", expression, ",", expression, { ",", expression }, ")"
              | "join"
              | weak-sequence
              | "pseudo", "(", identifier, ":", expression,
                  { ",", expression }, ")"
              | "(", "[", [ region-attributes ], "]", ":", expression, ")"
              | "(", "neg", ":", expression, ")"
              | "(", "assert", "[", condition, "]", ":", expression, ")"
              | "(", "interrupt", "[", interrupt-handler,
                  { ",", interrupt-handler }, "]", ":", expression, ")"
              | "(", expression, ")" ;
interaction   = identifier - "C" ;
region-attributes = region-attribute, { ",", region-attribute } ;
region-attribute = string
                 | "defer", "[", identifier, { ",", identifier }, "]"
                 | "invariant", "[", condition, "]" ;
interrupt-handler = identifier, ":", expression ;
```

`condition` is currently retained as normalized token text. Its internal
expression language remains delegated to the official condition grammar.

The shared design establishes these structural meanings:

- `seq` is SD weak sequencing.
- `([]: expression)` explicitly creates an unnamed SMD region;
  `(["Name"]: expression)` creates a named composite region.
- `par` inside a region represents SMD orthogonal behavior.
- `pseudo(type: ...)` records an SMD pseudostate and its branches.
- `neg` classifies enclosed traces as negative; `assert` classifies them as
  asserted and retains its condition.
- `interrupt[...]` records an AD interruptible body plus cancellation/handler
  paths. Its target-specific lowering still requires a documented rule.

The provisional precedence, from strongest to weakest, is:

1. Parentheses and primary expressions
2. Weak sequence (`seq`)
3. Sequence (`.`)
4. Parallel (`par`)
5. Alternative (`alt`)
6. Continuation chain (`>>`)

All four infix operators are provisionally left-associative and are represented as flat n-ary AST nodes.

## Required official decisions

Before extending the parser, the team must obtain and record:

- The complete grammar productions
- Confirmed precedence and associativity
- Interaction syntax and identifier character set
- Whether expressions may span multiple lines
- Comment and separator rules
- The complete condition grammar and conditional-join syntax
- Remaining SD-, SMD-, and AD-specific constructs (`opt`, `critical`,
  `break`, `ignore`, `consider`, `loop`, entry/exit/do, and activity attributes)
- Continuation and recursive-reference rules
- Valid examples and invalid counterexamples

Any uncertain rule must be raised as a group question rather than silently guessed.
