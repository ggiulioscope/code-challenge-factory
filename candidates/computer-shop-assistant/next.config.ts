import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: process.cwd() },
  outputFileTracingIncludes: { "/api/chat": ["./skills/**/SKILL.md"] },
};

export default config;
