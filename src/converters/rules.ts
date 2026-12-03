import type { DiagramType } from "../shared/types";
import type { CapabilityConstruct } from "./capabilities";

export interface ConversionRule {
  id: string;
  source: DiagramType | "*";
  target: DiagramType | "*";
  construct: CapabilityConstruct;
  action: "preserve" | "unsupported";
  description: string;
}

/**
 * Structural rule registry. The provisional parser defines only shared core
 * algebra, so those nodes are preserved. Diagram-specific extension nodes
 * remain unsupported until the official grammar and equivalence rules exist.
 */
export const CONVERSION_RULES: readonly ConversionRule[] = [
  ...(
    [
      "interaction",
      "continuation",
      "reference",
      "sequence",
      "alternative",
      "parallel",
    ] as const
  ).map((construct) => ({
    id: `core.${construct}.preserve`,
    source: "*" as const,
    target: "*" as const,
    construct,
    action: "preserve" as const,
    description: `Preserve the shared ${construct} structure.`,
  })),
  {
    id: "extension.unsupported",
    source: "*",
    target: "*",
    construct: "extension",
    action: "unsupported",
    description:
      "No target-specific rule is registered for this extension construct.",
  },
];

export function findConversionRule(
  source: DiagramType,
  target: DiagramType,
  construct: ConversionRule["construct"],
): ConversionRule | undefined {
  return CONVERSION_RULES.find(
    (rule) =>
      rule.construct === construct &&
      (rule.source === "*" || rule.source === source) &&
      (rule.target === "*" || rule.target === target),
  );
}
