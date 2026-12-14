import { getBackendBaseUrl } from "@/lib/backend-base-url";
import { sessionAuthHeaders } from "@/lib/forward-session-auth";
import { sanitizeUpstreamErrorJson } from "@/lib/proxy-upstream-error";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  const { id, action } = await params;
  if (action !== "yongshen" && action !== "chart") return new Response(null, { status: 404 });
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647) {
    return Response.json({ error: "invalid_id" }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const headers = await sessionAuthHeaders(req);
  headers.set("content-type", "application/json");
  const response = await fetch(`${getBackendBaseUrl()}/history/${id}/${action}`, {
    headers, method: "PATCH", body: JSON.stringify(body), cache: "no-store"
  });
  if (response.ok) return new Response(null, { status: 204 });
  return Response.json(sanitizeUpstreamErrorJson(response.status, await response.text(), "history_update_failed"), {
    status: response.status
  });
}
