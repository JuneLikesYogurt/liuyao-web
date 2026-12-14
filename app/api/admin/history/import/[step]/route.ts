import { getBackendBaseUrl } from "@/lib/backend-base-url";
import { sessionAuthHeaders } from "@/lib/forward-session-auth";

type Context = { params: Promise<{ step: string }> };

export async function GET(req: Request, context: Context) {
  if ((await context.params).step !== "template") return new Response(null, { status: 404 });
  const response = await fetch(getBackendBaseUrl() + "/admin/history/import/template", {
    headers: await sessionAuthHeaders(req), cache: "no-store"
  });
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "text/plain",
      "content-disposition": response.headers.get("content-disposition") ?? "inline"
    }
  });
}

export async function POST(req: Request, context: Context) {
  const { step } = await context.params;
  if (step !== "preview" && step !== "confirm") return new Response(null, { status: 404 });
  const max = 512 * 1024;
  if (Number(req.headers.get("content-length")) > max) return tooLarge();
  const reader = req.body?.getReader();
  if (!reader) return Response.json({ error: "请选择 CSV 文件" }, { status: 400 });
  const bytes = new Uint8Array(max);
  let length = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    if (length + part.value.length > max) {
      await reader.cancel();
      return tooLarge();
    }
    bytes.set(part.value, length);
    length += part.value.length;
  }
  const headers = await sessionAuthHeaders(req);
  headers.set("content-type", step === "preview" ? "text/csv; charset=UTF-8" : "application/json");
  const response = await fetch(getBackendBaseUrl() + "/admin/history/import/" + step, {
    method: "POST", headers, body: bytes.subarray(0, length), cache: "no-store"
  });
  return new Response(response.body, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "text/plain" }
  });
}

function tooLarge() {
  return Response.json({ error: "文件不可超过 512 KiB" }, { status: 413 });
}
