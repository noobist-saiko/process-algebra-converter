import { DIAGRAM_TYPES, type DiagramType } from "../shared/types";
import type { ProcessNode } from "./conversion-model";

export type CapabilityConstruct = ProcessNode["kind"];

export interface Capability {
  supported: boolean;
  /** Whether a conversion can preserve this construct without changing it. */
  preserves: boolean;
}

export type CapabilityMatrix = Record<
  DiagramType,
  Record<DiagramType, Record<CapabilityConstruct, Capability>>
>;

const ALL_CONSTRUCTS: CapabilityConstruct[] = [
  "interaction",
  "continuation",
  "reference",
  "sequence",
  "alternative",
  "parallel",
  "extension",
];

/** Core algebra has the same syntax in all three provisional profiles. */
export const CAPABILITY_MATRIX: CapabilityMatrix = Object.fromEntries(
  DIAGRAM_TYPES.map((source) => [
    source,
    Object.fromEntries(
      DIAGRAM_TYPES.map((target) => [
        target,
        Object.fromEntries(
          ALL_CONSTRUCTS.map((construct) => [
            construct,
            construct === "extension"
              ? { supported: false, preserves: false }
              : { supported: true, preserves: true },
          ]),
        ),
      ]),
    ),
  ]),
) as CapabilityMatrix;

export function supportsConstruct(
  source: DiagramType,
  target: DiagramType,
  construct: CapabilityConstruct,
): boolean {
  return CAPABILITY_MATRIX[source][target][construct].supported;
}
