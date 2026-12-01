import { tool } from "ai";
import { z } from "zod";
import { workloadSchema } from "../data/towers.ts";
import { checkBuild, searchTowers } from "../shop/builds.ts";
import { addSelection, snapshot, type AddResult } from "../shop/cart.ts";
import { centsSchema, familySchema, itemsSchema, skuSchema } from "../shop/catalog.ts";
import { getProduct, searchProducts } from "../shop/products.ts";
import { rankProducts } from "../shop/rankings.ts";
import type { Session } from "../shop/sessions.ts";
import { loadSkill, loadSkillInput } from "./skills.ts";

export const addToCartInput = z.object({
  kind: z.enum(["proposal", "items"]),
  proposalId: z.string().min(1).optional(),
  items: itemsSchema.optional(),
}).strict().refine(({ kind, proposalId, items }) =>
  kind === "proposal" ? Boolean(proposalId) && !items : Boolean(items) && !proposalId,
  "Provide either one proposal ID or selected items, according to kind.",
);

const searchInput = z.object({
  mode: z.enum(["towers", "products"]),
  workload: workloadSchema.optional(),
  budgetCents: centsSchema.optional(),
  brand: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  family: familySchema.optional(),
  text: z.string().min(1).optional(),
}).strict().refine(({ mode, workload, budgetCents, brand, model, family, text }) =>
  mode === "towers" ? !brand && !model && !family && !text : !workload && budgetCents === undefined,
  "Provide filters for the selected search mode.",
);

export function shopTools(session: Session, turnId: string) {
  function trace(toolName: string, outcome: string, skill?: string) {
    console.info(JSON.stringify({ turnId, toolName, skill, outcome }));
  }

  function recorded<Result>(
    toolName: string,
    toolCallId: string,
    execute: () => Result,
    skill?: string,
  ): Result {
    const key = JSON.stringify([turnId, toolCallId, toolName]);
    if (session.receipts.has(key)) {
      trace(toolName, "replayed", skill);
      return session.receipts.get(key) as Result;
    }
    const result = execute();
    session.receipts.set(key, result);
    return result;
  }

  return {
    loadSkill: tool({
      description: "Load the instructions for a shopping workflow by its registered name.",
      inputSchema: loadSkillInput,
      execute(input, { toolCallId }) {
        return recorded("loadSkill", toolCallId, async () => {
          try {
            const result = await loadSkill(input);
            trace("loadSkill", result.ok ? "success" : "rejected", input.name);
            return result;
          } catch {
            trace("loadSkill", "failed", input.name);
            return { ok: false as const, reason: "The skill instructions could not be loaded." };
          }
        }, input.name);
      },
    }),
    getCart: tool({
      description: "Read the current cart, including direct edits made from the cart panel.",
      inputSchema: z.object({}).strict(),
      execute(_input, { toolCallId }) {
        return recorded("getCart", toolCallId, () => {
          trace("getCart", "success");
          return snapshot(session);
        });
      },
    }),
    searchCatalog: tool({
      strict: false,
      description: "Search products by brand, model, family or text, or find supported towers by workload and budget in cents.",
      inputSchema: searchInput,
      execute(input, { toolCallId }) {
        return recorded("searchCatalog", toolCallId, () => {
          const result = input.mode === "towers" ? searchTowers(session, input) : searchProducts(input);
          trace("searchCatalog", "success");
          return result;
        });
      },
    }),
    getProduct: tool({
      description: "Get exact catalog specifications, price and stock by SKU.",
      inputSchema: z.object({ sku: skuSchema }).strict(),
      execute({ sku }, { toolCallId }) {
        return recorded("getProduct", toolCallId, () => {
          const result = getProduct(sku);
          trace("getProduct", result.status);
          return result;
        });
      },
    }),
    rankProducts: tool({
      description: "Rank in-stock products by the agreed workload benchmark and return all tied leaders.",
      inputSchema: z.object({ family: familySchema, metric: z.string().min(1) }).strict(),
      execute({ family, metric }, { toolCallId }) {
        return recorded("rankProducts", toolCallId, () => {
          const result = rankProducts(family, metric);
          trace("rankProducts", result.ok ? "success" : "rejected");
          return result;
        });
      },
    }),
    checkBuild: tool({
      description: "Check the exact parts and budget before proposing a build to the buyer.",
      inputSchema: z.object({ items: itemsSchema, budgetCents: centsSchema }).strict(),
      execute({ items, budgetCents }, { toolCallId }) {
        return recorded("checkBuild", toolCallId, () => {
          const result = checkBuild(session, items, budgetCents);
          trace("checkBuild", result.ok ? "success" : "rejected");
          return result;
        });
      },
    }),
    addToCart: tool({
      strict: false,
      description: "Add the buyer's selected items or exact checked build only when they ask to add.",
      inputSchema: addToCartInput,
      execute(input, { toolCallId, abortSignal }) {
        return recorded("addToCart", toolCallId, (): AddResult => {
          if (abortSignal?.aborted) {
            trace("addToCart", "aborted");
            return { ok: false, reason: "The request was interrupted before the cart changed." };
          }
          const parsed = addToCartInput.safeParse(input);
          let result: AddResult;
          if (!parsed.success) {
            result = { ok: false, reason: "Invalid cart selection." };
          } else {
            const items = parsed.data.kind === "items" ? parsed.data.items : session.proposals.get(parsed.data.proposalId ?? "")?.items;
            result = items ? addSelection(session, items) :
              { ok: false, reason: "That build proposal was not found in this session." };
          }
          trace("addToCart", result.ok ? "success" : "rejected");
          return result;
        });
      },
    }),
  };
}
