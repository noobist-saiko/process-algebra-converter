import type { Diagnostic, DiagramType, SourceSpan, ValidationStatus } from "../shared/types";

export type SemanticResolution = "resolved" | "unresolved";

export type CompletenessStatus = "complete" | "incomplete";

export type SemanticValidationStatus = Extract<
  ValidationStatus,
  "valid_complete" | "valid_incomplete"
>;

export type SemanticExpr =
  | { kind: "interaction"; name: string; span?: SourceSpan }
  | { kind: "continuation"; resolution: SemanticResolution; span?: SourceSpan }
  | {
      kind: "reference";
      target: string;
      resolution: SemanticResolution;
      targetEquation?: string;
      span?: SourceSpan;
    }
  | { kind: "sequence"; elements: SemanticExpr[]; span?: SourceSpan }
  | { kind: "continuation_chain"; elements: SemanticExpr[]; span?: SourceSpan }
  | { kind: "alternative"; branches: SemanticExpr[]; span?: SourceSpan }
  | { kind: "parallel"; branches: SemanticExpr[]; span?: SourceSpan }
  | { kind: "fork"; branches: SemanticExpr[]; span?: SourceSpan }
  | { kind: "join"; span?: SourceSpan }
  | {
      kind: "extension";
      construct: string;
      sourceForm: DiagramType;
      payload?: unknown;
      span?: SourceSpan;
    };

export interface SemanticEquation {
  name: string;
  nameSpan?: SourceSpan;
  span?: SourceSpan;
  expression: SemanticExpr;
  isEntry: boolean;
}

export interface ReferenceEntry {
  target: string;
  fromEquation: string;
  defined: boolean;
  span?: SourceSpan;
}

export interface ReferenceTable {
  definitions: Record<string, SemanticEquation>;
  references: ReferenceEntry[];
  unresolvedTargets: string[];
}

export interface RecursionInfo {
  recursiveEquations: string[];
  cycles: string[][];
}

export interface SemanticProgram {
  equations: SemanticEquation[];
  entryEquation?: string;
  referenceTable: ReferenceTable;
  recursion: RecursionInfo;
  completeness: CompletenessStatus;
  status: SemanticValidationStatus;
  diagnostics: Diagnostic[];
}
