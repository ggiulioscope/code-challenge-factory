"use client";

import { useChat } from "@ai-sdk/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { ShopMessage } from "../agent/assistant.ts";
import type { CartSnapshot } from "../shop/cart.ts";
import { sessionHeader } from "../shop/http.ts";
import { CartPanel } from "./cart-panel.tsx";

type CartState = { version: string; cart: CartSnapshot };

export default function Page() {
  const [current, setCurrent] = useState<CartState | null>(null);
  const [cartError, setCartError] = useState("");
  const [editing, setEditing] = useState(false);
  const editInFlight = useRef(false);
  const lastRequest = useRef(0);
  const currentVersion = useRef<string | null>(null);

  const requestCart = useCallback(async (method: "GET" | "DELETE", sku?: string) => {
    const requestNumber = ++lastRequest.current;
    const path = sku ? `/api/cart/items/${encodeURIComponent(sku)}` : "/api/cart";
    try {
      const response = await fetch(path, { method, cache: "no-store" });
      const version = response.headers.get(sessionHeader);
      if (!response.ok || !version) throw new Error("Cart request failed.");
      const cart: CartSnapshot = await response.json();
      if (currentVersion.current !== version) {
        if (requestNumber < lastRequest.current) return;
        currentVersion.current = version;
      }
      setCurrent((previous) => previous?.version === version && previous.cart.revision > cart.revision
        ? previous : { version, cart });
      if (requestNumber === lastRequest.current) setCartError("");
    } catch {
      if (requestNumber === lastRequest.current || method === "DELETE") {
        setCartError(method === "DELETE" ? "Could not confirm the cart edit." : "Could not refresh the cart.");
      }
    }
  }, []);

  const readCart = useCallback(() => requestCart("GET"), [requestCart]);
  async function editCart(sku?: string) {
    if (!current || editInFlight.current) return;
    editInFlight.current = true;
    setEditing(true);
    try {
      await requestCart("DELETE", sku);
    } finally {
      editInFlight.current = false;
      setEditing(false);
    }
  }

  const applyAddition = useCallback((version: string, cart: CartSnapshot) => {
    setCurrent((previous) => previous?.version === version && cart.revision > previous.cart.revision
      ? { version, cart } : previous);
  }, []);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void readCart();
  }, [readCart]);

  return (
    <main className="shop">
      <header className="masthead"><span className="shop-mark" aria-hidden="true">▦</span><h1>Computer Shop</h1></header>
      <div className="workspace">
        <Conversation key={current?.version ?? "loading"} ready={Boolean(current)} readCart={readCart} applyAddition={applyAddition} />
        <div className="cart-column">
          <CartPanel cart={current?.cart ?? null} editing={editing} onClear={() => void editCart()} onDelete={(sku) => void editCart(sku)} />
          {cartError && <p className="error" role="alert">{cartError} <button type="button" onClick={() => void readCart()}>Refresh cart</button></p>}
        </div>
      </div>
    </main>
  );
}

function Conversation({ ready, readCart, applyAddition }: {
  ready: boolean;
  readCart: () => Promise<void>;
  applyAddition: (version: string, cart: CartSnapshot) => void;
}) {
  const [draft, setDraft] = useState("");
  const [interrupted, setInterrupted] = useState(false);
  const transcript = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, stop, status, error } = useChat<ShopMessage>({
    onFinish({ isAbort, isDisconnect }) {
      if (isAbort || isDisconnect) setInterrupted(true);
      void readCart();
    },
  });

  useEffect(() => {
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.type === "tool-addToCart" && part.state === "output-available" && part.output.ok) {
          applyAddition(part.output.sessionVersion, part.output.cart);
        }
      }
    }
  }, [messages, applyAddition]);

  useEffect(() => {
    const element = transcript.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, status]);

  const busy = status === "submitted" || status === "streaming";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!ready || busy || !text) return;
    setDraft("");
    setInterrupted(false);
    void sendMessage({ text });
  }

  return (
    <section className="chat" aria-labelledby="chat-heading">
      <div className="panel-header"><h2 id="chat-heading">Shopping assistant</h2></div>
      <div className="transcript" ref={transcript} role="log" aria-label="Conversation">
        {messages.length === 0 && (
          <div className="welcome">
            <h3>What are you shopping for?</h3>
            <p className="muted">Build a desktop within your budget, find a specific part, or compare CPUs for your workload.</p>
          </div>
        )}
        {messages.map((message) => {
          const text = message.parts.flatMap((part) => part.type === "text" ? [part.text] : []).join("\n");
          if (!text && !message.metadata?.incomplete) return null;
          return (
            <div className={`entry entry-${message.role}`} key={message.id}>
              <div className="speaker">{message.role === "user" ? "You" : "Assistant"}</div>
              {text && <div className="bubble">{text}</div>}
              {message.metadata?.incomplete && <p className="muted">The assistant reached its step limit. This reply is incomplete.</p>}
            </div>
          );
        })}
        {busy && <p className="muted" role="status">{status === "submitted" ? "Sending…" : "Assistant is working…"}</p>}
        {interrupted && <p className="muted" role="status">Reply interrupted.</p>}
        {error && <p className="error" role="alert">{error.message || "The assistant could not finish this reply."}</p>}
      </div>
      <form className="composer" onSubmit={submit}>
        <input aria-label="Message" placeholder="Ask about parts or your cart" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!ready} />
        {busy ? <button type="button" className="primary" onClick={() => {
          setInterrupted(true);
          void stop().finally(readCart);
        }}>Stop</button> : <button className="primary" disabled={!ready || !draft.trim()}>Send</button>}
      </form>
    </section>
  );
}
