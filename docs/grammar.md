# Process Algebra Grammar

> Status: aligned with the current teacher-provided working grammar for the
> assignment subset. Recognition of an advanced construct does not imply that
> its cross-diagram conversion is supported.

The initial parser implements only the constructs explicitly demonstrated by the current assignment. This is a replaceable baseline, not a claim that the full course grammar has been recovered.

## Provisional lexical rules

- Identifiers begin with an ASCII letter or underscore and continue with ASCII letters, digits, or underscores.
- Keywords are case-sensitive. The required subset includes `alt`, `par`,
  `strict`, `ref`, `fork`, `join`, `guard`, `pre`, `post`, `name`, and
  `behavior`; advanced recognized syntax uses additional reserved words.
- `C` and `©` are continuations. `0` and `◉` are terminal forms.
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
sequence      = primary, { ( "." | "strict" ), primary } ;
weak-sequence = interaction, "seq", interaction, { "seq", interaction } ;
primary       = identifier
              | "C"
              | "©"
              | "0"
              | "◉"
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
interaction   = "(", interaction-condition, ",", interaction-wrapper,
                  ",", interaction-behavior, ")" ;
interaction-condition = "-" | "guard", "[", condition, "]" ;
interaction-wrapper = "-"
                    | [ "pre", "[", string, "]" ],
                      [ "post", "[", string, "]" ] ;
interaction-behavior = "name", "[", name,
                         [ ",", "smd", ":", name ], "]",
                         [ ",", "behavior", "[", behavior-spec, "]" ]
                     | "behavior", "[", behavior-spec, "]" ;
region-attributes = region-attribute, { ",", region-attribute } ;
region-attribute = string
                 | "defer", "[", identifier, { ",", identifier }, "]"
                 | "invariant", "[", condition, "]" ;
interrupt-handler = identifier, ":", expression ;
```

`condition` is currently retained as normalized token text. Its internal
expression language remains delegated to the official condition grammar.

The current assignment establishes these structural meanings:

- `seq` is SD weak sequencing.
- `([]: expression)` explicitly creates an unnamed SMD region;
  `(["Name"]: expression)` creates a named composite region.
- `par` inside a region represents SMD orthogonal behavior.
- `pseudo(type: ...)` records an SMD pseudostate and its branches.
- `neg` classifies enclosed traces as negative; `assert` classifies them as
  asserted and retains its condition.
- `interrupt[...]` records an AD interruptible body plus cancellation/handler
  paths. Its target-specific lowering still requires a documented rule.
- Guard and pre/post wrapper fields are structured interaction metadata and
  survive the required SMD/AD conversions.
- A simple region is first-class shared structure and remains identifiable in
  every required target representation.

The provisional precedence, from strongest to weakest, is:

1. Parentheses and primary expressions
2. Weak sequence (`seq`)
3. Sequence (`.`)
4. Parallel (`par`)
5. Alternative (`alt`)
6. Continuation chain (`>>`)

All four infix operators are provisionally left-associative and are represented as flat n-ary AST nodes.

## Outside the current conversion scope

The complete trigger/condition language, advanced combined fragments,
interrupt/catch/accept behavior, conditional joins, activity token semantics,
history, specialized pseudostates, and full entry/exit/do semantics remain
outside this task. The parser may retain some of this syntax, but the converter
must reject unsupported transformations explicitly.
