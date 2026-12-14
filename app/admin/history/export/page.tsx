import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ReadingExportForm, type ExportOptions } from "@/components/history/reading-export-form";
import { adminReadingFilters } from "@/lib/admin-reading-filters";
import { isAdminSession, TOKEN_COOKIE, USER_ROLE_COOKIE } from "@/lib/auth-cookie";
import { getBackendBaseUrl } from "@/lib/backend-base-url";

export default async function ExportReadingsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await cookies();
  const token = session.get(TOKEN_COOKIE)?.value;
  if (!isAdminSession(token, session.get(USER_ROLE_COOKIE)?.value)) redirect("/history");
  const params = await searchParams;
  const query = adminReadingFilters({
    get: (key) => Array.isArray(params[key]) ? params[key][0] ?? null : params[key] ?? null
  }).toString();
  const back = "/admin/history" + (query ? "?" + query : "");
  try {
    const response = await fetch(getBackendBaseUrl() + "/admin/history/export/fields?" + query, {
      headers: { Authorization: "Bearer " + token }, cache: "no-store"
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.error ?? "无法读取导出字段");
    return <ReadingExportForm options={data as ExportOptions} query={query} back={back} />;
  } catch (ex) {
    return (
      <main className="page page--narrow records-page">
        <h1 className="page-title">导出卦例</h1>
        <p role="alert" className="auth-message--error">{ex instanceof Error ? ex.message : "无法读取导出字段"}</p>
        <Link className="button button--outline" href={back}>返回修改筛选</Link>
      </main>
    );
  }
}
