import assert from "node:assert/strict";
import { test } from "node:test";
import { DELETE as clear, GET as cart } from "../app/api/cart/route.js";
import { DELETE as remove } from "../app/api/cart/items/[sku]/route.js";
import { POST as chat } from "../app/api/chat/route.js";
import { shop } from "../server.js";
const { sessionHeader, catalog } = shop;
const origin = "http://localhost";
const userMessage = (id, text) => ({ id, role: "user", parts: [{ type: "text", text }] });
const makeRequest = (path, cookie = "", init = {}) => new Request(origin + path, {
    ...init, headers: { cookie },
});
function modelStream(index, item, text) {
    const events = [
        { type: "response.created", response: { id: `resp_${index}`, created_at: 0, model: "gpt-6-luna" } },
        { type: "response.output_item.added", output_index: 0, item },
    ];
    if (text)
        events.push({ type: "response.output_text.delta", item_id: item.id, delta: text });
    events.push({ type: "response.output_item.done", output_index: 0, item });
    events.push({ type: "response.completed", response: {} });
    return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), {
        headers: { "Content-Type": "text/event-stream" },
    });
}
function toolStream(index, name, input) {
    return modelStream(index, {
        type: "function_call", id: `fc_${index}`, call_id: `call_${index}`,
        name, arguments: JSON.stringify(input), status: "completed",
    });
}
function textStream(index, text) {
    return modelStream(index, { type: "message", id: `msg_${index}` }, text);
}
test("streams an addition through the Responses adapter, then reads and edits the same cookie cart", async (t) => {
    const key = process.env.OPENAI_API_KEY;
    process.env.OPENAI_API_KEY = "test-only";
    t.after(() => {
        if (key === undefined)
            delete process.env.OPENAI_API_KEY;
        else
            process.env.OPENAI_API_KEY = key;
    });
    const replies = [
        () => toolStream(1, "loadSkill", { name: "find-product" }),
        () => toolStream(2, "searchCatalog", { mode: "products", brand: "ASUS", model: "RTX 5090" }),
        () => toolStream(3, "getProduct", { sku: "GPU-ASUS-5090" }),
        () => toolStream(4, "addToCart", { kind: "items", items: [{ sku: "GPU-ASUS-5090", quantity: 2 }] }),
        () => textStream(5, "The ASUS card is in your cart."),
        () => toolStream(6, "getCart", {}),
        () => textStream(7, "Your cart is empty."),
    ];
    const seen = [];
    t.mock.method(globalThis, "fetch", async (url, init) => {
        assert.equal(new URL(url).pathname, "/v1/responses");
        const request = JSON.parse(String(init.body));
        assert.equal(request.model, "gpt-6-luna");
        assert.equal(request.reasoning.effort, "none");
        for (const name of ["searchCatalog", "addToCart"]) {
            assert.equal(request.tools.find((tool) => tool.name === name)?.strict, false);
        }
        assert.ok(request.tools.every((tool) => tool.parameters.type === "object"));
        seen.push(request.input);
        const reply = replies.shift();
        assert.ok(reply, "unexpected model request");
        return reply();
    });
    const initial = cart(makeRequest("/api/cart"));
    const setCookie = initial.headers.get("Set-Cookie");
    assert.ok(setCookie && /HttpOnly.*SameSite=Lax.*Path=\//.test(setCookie));
    const cookie = setCookie.split(";")[0];
    const version = initial.headers.get(sessionHeader);
    const buyer = userMessage("shop-turn", "Add two ASUS RTX 5090 cards to my cart.");
    const chatRequest = (messages) => makeRequest("/api/chat", cookie, { method: "POST", body: JSON.stringify({ messages }) });
    const purchase = await chat(chatRequest([buyer]));
    assert.equal(purchase.status, 200);
    const events = (await purchase.text()).split("\n").filter((line) => line.startsWith("data: {")).map((line) => JSON.parse(line.slice(6)));
    const addition = events.find((event) => event.type === "tool-output-available" && event.toolCallId === "call_4");
    assert.ok(addition, JSON.stringify(events));
    assert.equal(addition.output.cart.totalCents, 559998);
    assert.equal(addition.output.sessionVersion, version);
    assert.ok(events.some((event) => event.type === "text-delta" && event.delta.includes("ASUS")));
    assert.match(JSON.stringify(seen[1]), /Find a product/);
    const unchanged = await cart(makeRequest("/api/cart", cookie)).json();
    assert.deepEqual(unchanged, addition.output.cart);
    const isolated = cart(makeRequest("/api/cart"));
    assert.notEqual(isolated.headers.get(sessionHeader), version);
    assert.deepEqual((await isolated.json()).lines, []);
    const invalid = await remove(makeRequest("/api/cart/items/invalid", cookie), { params: Promise.resolve({ sku: "invalid" }) });
    assert.equal(invalid.status, 400);
    const deleted = await remove(makeRequest("/api/cart/items/GPU-ASUS-5090", cookie), { params: Promise.resolve({ sku: "GPU-ASUS-5090" }) });
    assert.deepEqual(await deleted.json(), { revision: 2, currency: "USD", lines: [], totalCents: 0 });
    assert.equal((await clear(makeRequest("/api/cart", cookie)).json()).revision, 2);
    const followup = await chat(chatRequest([buyer, {
            id: "shop-answer", role: "assistant", parts: [
                { type: "tool-addToCart", toolCallId: "call_4", state: "output-available",
                    input: { kind: "items", items: [{ sku: "GPU-ASUS-5090", quantity: 2 }] }, output: addition.output },
                { type: "tool-getCart", toolCallId: "interrupted", state: "input-available", input: {} },
            ],
        }, userMessage("cart-turn", "What's in my cart now?")]));
    assert.equal(followup.status, 200);
    assert.match(await followup.text(), /Your cart is empty/);
    assert.match(JSON.stringify(seen.at(-1)), /"revision":2|\\"revision\\":2/);
    assert.equal(replies.length, 0);
});
test("rejects malformed chat envelopes before trying the provider", async () => {
    for (const body of ["{", '{"messages":[]}', '{"messages":[{"role":"user"}]}']) {
        const response = await chat(makeRequest("/api/chat", "", { method: "POST", body }));
        assert.equal(response.status, 400);
    }
});
test("marks the chat as incomplete when the agent exhausts its 16-step budget", async (t) => {
    const key = process.env.OPENAI_API_KEY;
    process.env.OPENAI_API_KEY = "test-only";
    t.after(() => {
        if (key === undefined)
            delete process.env.OPENAI_API_KEY;
        else
            process.env.OPENAI_API_KEY = key;
    });
    let requests = 0;
    t.mock.method(globalThis, "fetch", async () => toolStream(++requests, "getCart", {}));
    const response = await chat(makeRequest("/api/chat", "", {
        method: "POST",
        body: JSON.stringify({ messages: [userMessage("limit-turn", "What is in my cart?")] }),
    }));
    assert.equal(response.status, 200);
    assert.match(await response.text(), /"incomplete":true/);
    assert.equal(requests, 16);
});
test("the product skill receives variant details and an unavailable SKU without changing the cart", async (t) => {
    const inventory = catalog;
    const second = "GPU-ASUS-TUF-5090";
    const variant = {
        ...inventory.get("GPU-ASUS-5090"), sku: second, name: "ASUS TUF RTX 5090", model: "TUF RTX 5090",
        stock: 1, unitPriceCents: 249999,
    };
    inventory.set(second, variant);
    const key = process.env.OPENAI_API_KEY;
    process.env.OPENAI_API_KEY = "test-only";
    t.after(() => {
        inventory.delete(second);
        if (key === undefined)
            delete process.env.OPENAI_API_KEY;
        else
            process.env.OPENAI_API_KEY = key;
    });
    const responses = [
        () => toolStream(1, "loadSkill", { name: "find-product" }),
        (request) => {
            assert.match(JSON.stringify(request.input), /Wait for a selection before adding/);
            return toolStream(2, "searchCatalog", { mode: "products", brand: "ASUS", model: "RTX 5090" });
        },
        () => toolStream(3, "getProduct", { sku: "GPU-ASUS-5090" }),
        () => toolStream(4, "getProduct", { sku: second }),
        () => textStream(5, "Which variant would you like, ROG Astral or TUF?"),
        () => toolStream(6, "loadSkill", { name: "find-product" }),
        () => toolStream(7, "getProduct", { sku: second }),
        () => textStream(8, "The ASUS TUF card is out of stock."),
    ];
    t.mock.method(globalThis, "fetch", async (_url, options) => {
        const action = responses.shift();
        assert.ok(action);
        return action(JSON.parse(String(options.body)));
    });
    const session = cart(makeRequest("/api/cart"));
    const cookie = session.headers.get("Set-Cookie").split(";")[0];
    const send = async (id, text) => {
        const response = await chat(makeRequest("/api/chat", cookie, {
            method: "POST", body: JSON.stringify({ messages: [userMessage(id, text)] }),
        }));
        assert.equal(response.status, 200);
        return response.text();
    };
    const ambiguous = await send("variants", "Add the ASUS RTX 5090.");
    assert.match(ambiguous, /Which variant would you like/);
    assert.match(ambiguous, /"sku":"GPU-ASUS-5090"/);
    assert.match(ambiguous, /"sku":"GPU-ASUS-TUF-5090"/);
    inventory.set(second, { ...variant, stock: 0 });
    const unavailable = await send("unavailable", "Add the ASUS TUF RTX 5090.");
    assert.match(unavailable, /"status":"out-of-stock"/);
    assert.match(unavailable, /out of stock/);
    assert.equal(responses.length, 0);
    assert.deepEqual(await cart(makeRequest("/api/cart", cookie)).json(), { revision: 0, currency: "USD", lines: [], totalCents: 0 });
});
