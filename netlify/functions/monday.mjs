// Relay for monday.com API calls.
// The platform (a static page) posts GraphQL queries here; this function
// adds the monday API token from the MONDAY_TOKEN environment variable
// (Netlify: Site configuration → Environment variables) and forwards the
// query server-side. The token never appears in the public repo or in the
// browser, so it cannot be scraped and auto-revoked again.
const ALLOWED_ORIGINS = [
  "https://box-united.github.io",
  "https://boxunited-financialplatform.netlify.app",
];

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, API-Version",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export default async (req) => {
  const origin = req.headers.get("origin") || "";
  if (!ALLOWED_ORIGINS.includes(origin)) {
    return new Response(JSON.stringify({ errors: ["Origin not allowed"] }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ errors: ["POST only"] }), { status: 405, headers: cors });
  const token = process.env.MONDAY_TOKEN;
  if (!token) {
    return new Response(JSON.stringify({ errors: ["Relay not configured: set the MONDAY_TOKEN environment variable in Netlify and redeploy"] }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
  const body = await req.text();
  const upstream = await fetch("https://api.monday.com/v2", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": token,
      "API-Version": req.headers.get("api-version") || "2024-01",
    },
    body,
  });
  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
};

export const config = { path: "/api/monday" };
