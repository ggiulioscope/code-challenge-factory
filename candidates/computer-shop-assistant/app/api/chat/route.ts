import { randomUUID } from "node:crypto";
import { createAgentUIStreamResponse, isToolUIPart, safeValidateUIMessages } from "ai";
import { z } from "zod";
import { createAssistant, stepLimit, type ShopMessage } from "../../../agent/assistant.ts";
import { resolveSession } from "../../../shop/sessions.ts";

export const runtime = "nodejs";
const envelope = z.object({ messages: z.array(z.unknown()).min(1) });
const metadataSchema = z.object({ incomplete: z.boolean().optional() }).optional();

export async function POST(request: Request) {
  const body = envelope.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response("Invalid chat message envelope.", { status: 400 });

  const { session, headers } = resolveSession(request);
  const validation = await safeValidateUIMessages<ShopMessage>({
    messages: body.data.messages, metadataSchema,
  });
  const latest = validation.success ? validation.data.at(-1) : undefined;
  if (!validation.success || latest?.role !== "user" || latest.parts.length === 0 ||
      !latest.parts.every((part) => part.type === "text") ||
      !latest.parts.some((part) => part.type === "text" && part.text.trim())) {
    return new Response("Invalid chat messages. Send a text message to start a turn.", { status: 400, headers });
  }

  const turnId = latest.id;
  const reportError = (error: unknown) => {
    const name = error instanceof Error ? error.name : "UnknownError";
    console.error(JSON.stringify({ turnId, name, outcome: "chat failed" }));
    return "The assistant could not finish this reply. Your cart has been saved.";
  };
  if (!process.env.OPENAI_API_KEY) {
    return new Response("The assistant is unavailable. Set OPENAI_API_KEY on the server to enable chat.", { status: 503, headers });
  }

  const history = validation.data.flatMap((message) => {
    if (message.role !== "assistant") return [message];
    const parts = message.parts.filter((part) => !isToolUIPart(part) ||
      (part.state === "output-available" && !part.preliminary) || part.state === "output-error");
    return parts.some((part) => part.type !== "step-start") ? [{ ...message, parts }] : [];
  });
  let steps = 0;
  try {
    return await createAgentUIStreamResponse({
      agent: createAssistant(session, turnId),
      uiMessages: history,
      abortSignal: request.signal,
      generateMessageId: randomUUID,
      sendReasoning: false,
      headers,
      onStepFinish(step) {
        steps++;
        for (const part of step.content) {
          if (part.type === "tool-error") {
            console.info(JSON.stringify({ turnId, toolName: part.toolName, outcome: "failed" }));
          }
        }
      },
      messageMetadata: ({ part }) => part.type === "finish" && steps >= stepLimit && part.finishReason !== "stop"
        ? { incomplete: true } : undefined,
      onError: reportError,
    });
  } catch (error) {
    if (error instanceof Error && ["AI_TypeValidationError", "AI_InvalidPromptError", "AI_MessageConversionError"].includes(error.name)) {
      return new Response("Invalid chat message history.", { status: 400, headers });
    }
    return new Response(reportError(error), { status: 502, headers });
  }
}
