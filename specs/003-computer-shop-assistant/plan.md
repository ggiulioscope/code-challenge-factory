# Implementation Plan — Computer Shop Purchasing Assistant

**Date** 2026-11-27 · **Spec Kit feature** `003-computer-shop-assistant` · **Git branch** `master`  
**Inputs** [Feature spec](spec.md) and [agreed technology choices](../002-computer-shop-assistant/spec.md)

## Summary

Build one local computer shop app. A buyer can assemble a desktop within budget, find an exact product, or compare CPUs for a workload. A single streaming agent loads one of three skills and uses server-side catalog and cart tools. The buyer sees the cart beside the chat and can delete individual lines or clear it directly.

## Technical Context

| Area | Decision |
| --- | --- |
| Runtime and UI | Node.js 24, strict TypeScript, Next.js App Router, React, and plain CSS. Use one npm package, one local Node process, and same-origin route handlers. |
| Agent | Vercel AI SDK core, React hook, OpenAI provider, and schema-validated tools using Zod. Use `ToolLoopAgent`, `useChat`, and OpenAI Responses with `gpt-6-luna` and medium reasoning. |
| Storage | Bundled catalog and supported configurations. Keep proposals, tool execution receipts, and cart state in memory per browser session. |
| Test approach | Built-in Node test runner for deterministic catalog and cart cases, strict type checking, and live browser walkthroughs for skill choice, tool sequence, and shopping outcomes. |
| Target and scale | Desktop browser, curated parts inventory, three shopping skills, one local demo instance. OpenAI credentials are server-side. |
| Interaction goals | Stream the reply as it arrives. Direct cart edits take one local request. A chat interruption preserves completed cart changes. |

## Constitution Check

**Before research.** The repository constitution contains unfilled template headings. The applicable project conventions are strict TypeScript and an independently runnable candidate package. The approved live-model requirement governs this demo’s external service dependency.

**After design.** The contracts use validated inputs, server-owned shop calculations, and a session-scoped cart. The package has independent type and domain checks plus a live acceptance walkthrough. Both design reviews pass.

## Project Structure

### Documentation

- [Research decisions](research.md)
- [Data model, fixtures, and state transitions](data-model.md)
- [Browser and tool contracts](contracts/shop.md)
- [Quickstart and acceptance walkthroughs](quickstart.md)

### Planned source

```text
candidates/computer-shop-assistant/
  app/                     React chat, cart panel, and same-origin API routes
  agent/                   Agent configuration, tool bindings, skill registry
  skills/                  Three bundled SKILL.md files
  shop/                    Catalog search, rankings, build checks, sessions and carts
  data/                    Products and supported tower configurations
  tests/                   Catalog, tool and cart contract checks
  package.json
  package-lock.json
  tsconfig.json
```

## Implementation sequence

1. Seed a supported desktop within $1,000, distinguishable GPUs, and CPUs with different workload leaders. Validate the catalog, component roles, rankings, stock limits, and integer-cent totals.
2. Implement session carts, build proposals, and direct cart routes. Test all-or-nothing additions, repeated quantities, line deletion, clearing, and independent browser sessions.
3. Bind shop functions to the SDK tools and bundle the three skills. Add the streaming chat route, live provider settings, bounded loop, and terminal tool trace. Verify follow-up references and switches between flows.
4. Connect the left chat and right cart. Apply authoritative snapshots after edits and reconcile after interrupted streams. Run the type check, domain tests, and all live scenarios in the quickstart.

The planned package is for the working shopping demo. Implementation and candidate challenge authoring are separate phases.
