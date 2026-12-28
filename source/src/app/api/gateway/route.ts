import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface RelayBody {
  url?: string;
  path?: string;
  method?: string;
  token?: string;
  body?: unknown;
}

/**
 * Same-origin relay to the owner's MT5 Gateway (the gateway sends no CORS headers).
 * The token is forwarded once in the `auth-token` header and never stored or logged.
 * Only https gateways and /api/ paths are allowed; nothing else is proxied.
 */
export async function POST(req: Request) {
  const body = ((await req.json().catch(() => null)) ?? null) as RelayBody | null;
  const url = (body?.url ?? "").trim().replace(/\/+$/, "");
  const path = body?.path ?? "";
  const method = body?.method === "POST" ? "POST" : "GET";
  const token = (body?.token ?? "").trim();

  if (!/^https:\/\/[^\s]+$/i.test(url) || !path.startsWith("/api/") || path.startsWith("//") || !token) {
    return NextResponse.json({ ok: false, status: 0, error: "Relay needs an https gateway address, an /api/ path and a token." }, { status: 400 });
  }

  try {
    const r = await fetch(url + path, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(method === "POST" ? 60000 : 45000),
      headers: { "auth-token": token, Accept: "application/json", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
      ...(method === "POST" ? { body: JSON.stringify(body?.body ?? {}) } : {}),
    });
    const text = await r.text();
    let data: unknown;
    try { data = JSON.parse(text); } catch { data = text; }
    return NextResponse.json({ ok: r.ok, status: r.status, data });
  } catch {
    return NextResponse.json({ ok: false, status: 0, error: "The gateway could not be reached. Check the address and try again." }, { status: 502 });
  }
}
