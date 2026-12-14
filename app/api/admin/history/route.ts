import { ADMIN_FILTER_KEYS } from "@/lib/admin-reading-filters";
import { sessionAuthHeaders } from "@/lib/forward-session-auth";

import { getBackendBaseUrl } from "@/lib/backend-base-url";
import {
  proxyMalformedUpstreamBody,
  sanitizeUpstreamErrorJson
} from "@/lib/proxy-upstream-error";

export const runtime = "nodejs";

const FORWARD_PARAMS = ["page", "size", ...ADMIN_FILTER_KEYS] as const;

export async function GET(req: Request) {
  const incoming = new URL(req.url);

  const backend = new URL(`${getBackendBaseUrl()}/admin/history`);
  for (const key of FORWARD_PARAMS) {
    const value = incoming.searchParams.get(key);
    if (value != null && value !== "") {
      backend.searchParams.set(key, value);
    }
  }

  const headers = await sessionAuthHeaders(req);

  const res = await fetch(backend.toString(), { method: "GET", headers });
  const text = await res.text();

  let data: unknown;
  try {
    data = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    return proxyMalformedUpstreamBody(text, "bad_admin_history_response");
  }

  if (!res.ok) {
    return Response.json(
      sanitizeUpstreamErrorJson(res.status, text, "bad_admin_history_response"),
      { status: res.status }
    );
  }

  return Response.json(data, { status: res.status });
}
