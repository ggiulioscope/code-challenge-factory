const config = {
    turbopack: { root: process.cwd() },
    outputFileTracingIncludes: { "/api/chat": ["./skills/**/SKILL.md"] },
};
export default config;
