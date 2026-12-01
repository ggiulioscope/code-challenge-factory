import { z } from "zod";
import { itemsSchema, type Selection } from "../shop/catalog.ts";
import { catalog } from "./products.ts";

export const workloadSchema = z.enum(["general", "gaming", "rendering"]);
export type Workload = z.infer<typeof workloadSchema>;

const commonParts: Selection = [
  { sku: "MB-B650", quantity: 1 },
  { sku: "RAM-32", quantity: 1 },
  { sku: "SSD-1TB", quantity: 1 },
  { sku: "PSU-650", quantity: 1 },
  { sku: "CASE-AIR", quantity: 1 },
];

const towerSchema = z.object({
  id: z.string().min(1),
  workloads: z.array(workloadSchema).min(1),
  items: itemsSchema.refine((items) => items.every(({ sku }) => catalog.has(sku)), "Tower contains an unknown SKU"),
  tradeoff: z.string().min(1),
});

export const towers = z.array(towerSchema).parse([
  {
    id: "general-desktop",
    workloads: ["general", "gaming"],
    items: [{ sku: "CPU-7600", quantity: 1 }, ...commonParts],
    tradeoff: "Lower cost and integrated graphics for display and everyday work. No dedicated graphics card for demanding games.",
  },
  {
    id: "rendering-desktop",
    workloads: ["rendering"],
    items: [{ sku: "CPU-7900", quantity: 1 }, ...commonParts],
    tradeoff: "A higher-priced CPU for faster CPU rendering. It still uses integrated graphics and is best for workloads that do not need a dedicated GPU.",
  },
]);
