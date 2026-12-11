// Relay for monday.com API calls.
// Browsers are being CORS-blocked when calling api.monday.com directly,
// so the platform posts the same query here instead and this function
// forwards it server-side, where CORS does not apply, then returns the
// result with headers the browser accepts.
const ALLOWED_ORIGINS = [
  "https://box-united.github.io",
  "https://boxunited-financialplatform.netlify.app",
];

function corsHeaders(req) {
  const origin = req.headers.get("origin") || "";
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, API-Version, X-Monday-Token",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export default async (req) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers: cors });
  const body = await req.text();
  const upstream = await fetch("https://api.monday.com/v2", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": req.headers.get("x-monday-token") || req.headers.get("authorization") || process.env.MONDAY_TOKEN || "",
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
