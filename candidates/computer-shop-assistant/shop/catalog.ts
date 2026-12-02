import { z } from "zod";

export const skuSchema = z.string().regex(/^[A-Z0-9][A-Z0-9-]{0,79}$/);
export const componentRoles = ["cpu", "motherboard", "memory", "storage", "psu", "case", "cooler", "gpu"] as const;
export const familySchema = z.enum(componentRoles);
export const metricSchema = z.enum(["gaming", "rendering"]);
export const centsSchema = z.number().int().nonnegative();
export const itemSchema = z.object({ sku: skuSchema, quantity: z.number().int().positive() }).strict();
export const itemsSchema = z.array(itemSchema).min(1);

const identity = z.object({
  sku: skuSchema,
  name: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  unitPriceCents: centsSchema,
  stock: z.number().int().nonnegative(),
});
const productSchema = z.discriminatedUnion("family", [
  identity.extend({
    family: z.literal("cpu"),
    specs: z.object({
      socket: z.string().min(1),
      includesCooler: z.boolean(),
      integratedGraphics: z.boolean(),
      scores: z.object({ gaming: z.number().nonnegative(), rendering: z.number().nonnegative() }),
    }),
  }),
  identity.extend({ family: z.literal("motherboard"), specs: z.object({ socket: z.string(), memoryType: z.string(), formFactor: z.string() }) }),
  identity.extend({ family: z.literal("memory"), specs: z.object({ capacityGB: z.number().positive(), memoryType: z.string() }) }),
  identity.extend({ family: z.literal("storage"), specs: z.object({ capacityGB: z.number().positive(), interface: z.string() }) }),
  identity.extend({ family: z.literal("psu"), specs: z.object({ watts: z.number().positive() }) }),
  identity.extend({ family: z.literal("case"), specs: z.object({ formFactor: z.string() }) }),
  identity.extend({ family: z.literal("cooler"), specs: z.object({ socket: z.string() }) }),
  identity.extend({ family: z.literal("gpu"), specs: z.object({ memoryGB: z.number().positive() }) }),
]);

export type Product = z.infer<typeof productSchema>;
export type Selection = z.infer<typeof itemSchema>[];
export type Catalog = ReadonlyMap<string, Product>;
export type Family = z.infer<typeof familySchema>;

export function createCatalog(records: unknown): Catalog {
  const products = z.array(productSchema).parse(records);
  const bySku = new Map(products.map((product) => [product.sku, product]));
  if (bySku.size !== products.length) throw new Error("Catalog SKUs must be unique.");
  return bySku;
}
