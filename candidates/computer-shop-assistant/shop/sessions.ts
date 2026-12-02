import { randomUUID } from "node:crypto";
import { sessionHeader } from "./http.ts";
import type { Selection } from "./catalog.ts";
export type Proposal = {
  id: string;
  items: Selection;
  budgetCents: number;
  totalCents: number;
  remainderCents: number;
};

export type Session = {
  id: string;
  version: string;
  revision: number;
  quantities: Map<string, number>;
  proposals: Map<string, Proposal>;
  receipts: Map<string, unknown>;
};

export function createSession(): Session {
  return {
    id: randomUUID(), version: randomUUID(), revision: 0, quantities: new Map(),
    proposals: new Map(), receipts: new Map(),
  };
}

const shared = globalThis as typeof globalThis & { computerShopSessions?: Map<string, Session> };
const sessions = shared.computerShopSessions ??= new Map();
const cookieName = "computer_shop_session";


export function resolveSession(request: Request) {
  const sessionId = request.headers.get("cookie")?.split(";")
    .map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  const existing = sessionId ? sessions.get(sessionId) : undefined;
  const session = existing ?? createSession();
  const headers = new Headers({ [sessionHeader]: session.version, "Cache-Control": "no-store" });
  if (!existing) {
    sessions.set(session.id, session);
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers.set("Set-Cookie", `${cookieName}=${session.id}; HttpOnly; SameSite=Lax; Path=/${secure}`);
  }
  return { session, headers };
}
