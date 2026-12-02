import { deleteLine } from "../../../../../shop/cart.ts";
import { skuSchema } from "../../../../../shop/catalog.ts";
import { resolveSession } from "../../../../../shop/sessions.ts";

export async function DELETE(request: Request, { params }: { params: Promise<{ sku: string }> }) {
  const sku = skuSchema.safeParse((await params).sku);
  if (!sku.success) {
    return Response.json({ error: "Invalid product SKU." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const { session, headers } = resolveSession(request);
  return Response.json(deleteLine(session, sku.data), { headers });
}
