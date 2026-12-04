import type { Diagnostic, SourceSpan } from "../shared/types";

export const TOKEN_TYPES = {
  identifier: "identifier",
  equals: "equals",
  dot: "dot",
  colon: "colon",
  continuationChain: "continuationChain",
  comma: "comma",
  leftParen: "leftParen",
  rightParen: "rightParen",
  leftBracket: "leftBracket",
  rightBracket: "rightBracket",
  stringLiteral: "stringLiteral",
  numberLiteral: "numberLiteral",
  conditionSymbol: "conditionSymbol",
  alt: "alt",
  par: "par",
  seq: "seq",
  ref: "ref",
  fork: "fork",
  join: "join",
  pseudo: "pseudo",
  neg: "neg",
  assert: "assert",
  interrupt: "interrupt",
  defer: "defer",
  invariant: "invariant",
  newline: "newline",
  eof: "eof",
} as const;

export type TokenType = (typeof TOKEN_TYPES)[keyof typeof TOKEN_TYPES];

export interface Token {
  type: TokenType;
  lexeme: string;
  span: SourceSpan;
}

export interface LexResult {
  tokens: Token[];
  diagnostics: Diagnostic[];
}

