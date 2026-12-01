import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { openai } from "@ai-sdk/openai";
import { tool, stepCountIs, ToolLoopAgent, createAgentUIStreamResponse, isToolUIPart, safeValidateUIMessages } from "ai";
import { z } from "zod";
import { startShop } from "./shop.js";

export const shop = startShop({ randomUUID, readFile, openai, tool, stepCountIs, ToolLoopAgent,
  createAgentUIStreamResponse, isToolUIPart, safeValidateUIMessages, z });
