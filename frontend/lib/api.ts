// Empty by default: the browser calls /api/* on its own origin and Next.js forwards it
// to the backend (see rewrites in next.config.mjs). This works on localhost and behind
// proxies such as GitHub Codespaces without CORS or exposing the API port.
// Set NEXT_PUBLIC_API_URL only to call a separately hosted API directly.
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
