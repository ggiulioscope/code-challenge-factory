# Phase 0 research — Computer Shop Purchasing Assistant

## Live agent and streaming chat

**Decision.** Use one Next.js App Router app on Node.js 24. React’s `useChat` submits messages to a same-origin route. Return `createAgentUIStreamResponse` with a `ToolLoopAgent`, the incoming UI messages, and the request abort signal. Use `openai.responses('gpt-6-luna')` and explicitly set `providerOptions.openai.reasoningEffort` to `medium`. Keep the key in the server environment. Install compatible AI SDK packages together and commit their resolved lockfile during implementation.

**Rationale.** The SDK handles model steps, tool results, and streaming. Responses supports the combination of function calling and medium reasoning on Luna. Next.js route handlers take the same Web Request and Response types as the SDK. [OpenAI model](https://developers.openai.com/api/docs/models/gpt-6-luna) · [OpenAI provider](https://ai-sdk.dev/providers/ai-sdk-providers/openai) · [Agent stream](https://ai-sdk.dev/docs/reference/ai-sdk-core/create-agent-ui-stream-response) · [Route handlers](https://nextjs.org/docs/app/getting-started/route-handlers)

**Alternatives considered.** Vite and a separate HTTP server would split startup and routing across two development services. A custom agent loop or a workflow graph would add orchestration to three short conversations.

## Skills and verification

**Decision.** Bundle three Markdown skills in an allowlisted registry. Advertise their names and descriptions in the agent instructions. On entering a shopping flow, load the named skill and follow its tool sequence. Emit a server-terminal record of the turn ID, tool name, skill name when loading, and operation outcome. Cap a turn at 16 model steps. At the limit, end the turn with a visible status if an answer is incomplete.

**Rationale.** The same agent can switch skills across turns. Model calls propose actions while server functions compute shop facts. A terminal trace lets the operator verify the walkthrough without adding a buyer-facing debug screen. [Agent loop](https://ai-sdk.dev/docs/agents/building-agents) · [Skill loading](https://ai-sdk.dev/cookbook/guides/agent-skills)

**Alternatives considered.** A single prompt would hide skill selection. One agent per skill would require conversation and cart handoffs.

## Catalog, compatibility, and benchmarks

**Decision.** Bundle products and explicitly supported complete tower combinations. Let catalog search surface candidate combinations, then check the selected SKUs against the catalog, stock, budget, and supported sets. Use integer USD cents and illustrative, workload-specific CPU scores.

**Rationale.** The agent can find a viable tower without guessing sockets or searching through arbitrary combinations. The shop can demonstrate a verified lowest available total if the budget is too low. Catalog filters and rankings have deterministic tests.

**Alternatives considered.** Live retailer feeds and a general-purpose hardware compatibility engine would require external data maintenance beyond the curated demo.

## One cart per buyer session

**Decision.** Use a server-issued opaque session cookie and a process-wide in-memory cart store in a single local Node process. Share synchronous cart operations across chat tools and direct HTTP edits. Return revisioned snapshots. Re-read the cart when the chat stream ends, including on error.

**Rationale.** A delete may reach the browser before an older streamed addition result. Revisions preserve the most recent display. A final read recovers a successful addition even when the model’s follow-up reply fails. [AI SDK client error handling](https://ai-sdk.dev/docs/ai-sdk-ui/error-handling)

**Alternatives considered.** Replaying the transcript would miss direct edits. A database would mainly add durability across server restarts, which this demo does not require.
