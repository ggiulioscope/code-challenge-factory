import { readFile } from "node:fs/promises";
import { z } from "zod";

const skills: Readonly<Record<string, { description: string; file: string }>> = {
  "choose-within-family": { description: "Compare products in a family on the buyer's workload benchmark.", file: "skills/choose-within-family/SKILL.md" },
  "find-product": { description: "Find a specific brand, model or SKU and check its price and stock.", file: "skills/find-product/SKILL.md" },
  "build-to-budget": { description: "Assemble and check a complete desktop within budget.", file: "skills/build-to-budget/SKILL.md" },
};

export const skillDescriptions = Object.entries(skills)
  .map(([name, skill]) => `${name}: ${skill.description}`).join("\n");

export const loadSkillInput = z.object({
  name: z.enum(Object.keys(skills)),
}).strict();

export async function loadSkill({ name }: z.infer<typeof loadSkillInput>) {
  const match = Object.entries(skills).find(([key]) => key === name);
  if (!match) return { ok: false as const, reason: "Unknown shopping skill." };
  return { ok: true as const, name, instructions: await readFile(match[1].file, "utf8") };
}
