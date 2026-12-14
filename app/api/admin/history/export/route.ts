import { getBackendBaseUrl } from "@/lib/backend-base-url";
import { sessionAuthHeaders } from "@/lib/forward-session-auth";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "导出请求格式无效" }, { status: 400 });
  }
  const headers = await sessionAuthHeaders(req);
  headers.set("content-type", "application/json");
  const response = await fetch(getBackendBaseUrl() + "/admin/history/export", {
    headers, method: "POST", body: JSON.stringify(body), cache: "no-store"
  });
  const responseHeaders = new Headers();
  for (const key of ["content-type", "content-disposition"]) {
    const value = response.headers.get(key);
    if (value) responseHeaders.set(key, value);
  }
  responseHeaders.set("cache-control", "no-store");
  return new Response(response.body, { status: response.status, headers: responseHeaders });
}
