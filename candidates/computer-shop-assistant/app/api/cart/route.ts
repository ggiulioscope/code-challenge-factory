import { clearCart, snapshot } from "../../../shop/cart.ts";
import { resolveSession } from "../../../shop/sessions.ts";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const { session, headers } = resolveSession(request);
  return Response.json(snapshot(session), { headers });
}

export function DELETE(request: Request) {
  const { session, headers } = resolveSession(request);
  return Response.json(clearCart(session), { headers });
}
