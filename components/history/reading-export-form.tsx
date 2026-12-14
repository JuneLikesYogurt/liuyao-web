"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { formatReadingSource } from "@/lib/reading-source";

type Field = { id: string; label: string; group: string; selected: boolean };
export type ExportOptions = { total: number; fields: Field[] };

const PREFERENCE = "liuyao-reading-export-columns";
const LABELS: Record<string, string> = {
  title: "标题", date_from: "起始日期", date_to: "结束日期", date_presence: "公历",
  month_branch: "月支", day_ganzhi: "日干支", source: "来源", user_id: "用户编号",
  fulfilled: "整卦应验", q: "搜索", has_feedback: "有反馈"
};

function filterValue(key: string, value: string): string {
  if (key === "source") return formatReadingSource(value);
  if (key === "fulfilled") return value === "true" ? "已应验" : value === "false" ? "未应验" : "未判断";
  if (key === "date_presence") return value === "missing" ? "无公历时间" : "有公历时间";
  if (key === "has_feedback") return value === "true" ? "有" : "无";
  return value;
}

export function ReadingExportForm({ options, query, back }: { options: ExportOptions; query: string; back: string }) {
  const [selected, setSelected] = useState(() => new Set(options.fields.filter(f => f.selected).map(f => f.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const groups = useMemo(() => {
    const map = new Map<string, Field[]>();
    for (const field of options.fields) {
      const group = map.get(field.group) ?? [];
      group.push(field);
      map.set(field.group, group);
    }
    return Array.from(map);
  }, [options.fields]);

  useEffect(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem(PREFERENCE) ?? "null");
      if (Array.isArray(stored)) {
        setSelected(new Set(options.fields.filter(f => stored.includes(f.id)).map(f => f.id)));
      }
    } catch {
      // Sheet selection remains usable if session storage is unavailable.
    }
  }, [options.fields]);

  function change(ids: string[], checked: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    setSelected(next);
    setError("");
    try {
      sessionStorage.setItem(PREFERENCE, JSON.stringify(Array.from(next)));
    } catch {
      // Selection stays available in this page.
    }
  }

  async function download(event: FormEvent) {
    event.preventDefault();
    if (busy || selected.size === 0) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/history/export", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          filters: Object.fromEntries(new URLSearchParams(query)),
          fields: options.fields.filter(f => selected.has(f.id)).map(f => f.id)
        })
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "导出失败，请稍后重试。");
      }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "liuyao-readings.csv";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "导出失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  const filters = Array.from(new URLSearchParams(query));
  return (
    <main className="page page--narrow records-page">
      <header className="page-head">
        <h1 className="page-title">导出卦例</h1>
      </header>
      <section className="detail-section">
        <Link className="button button--outline" href={back}>返回修改筛选</Link>
        <p>匹配 {options.total} 条卦例</p>
        <p>{filters.length ? filters.map(([key, value]) => `${LABELS[key]}：${filterValue(key, value)}`).join(" · ") : "全部卦例"}</p>
        <form onSubmit={(event) => void download(event)}>
          {groups.map(([name, fields]) => (
            <fieldset key={name} className="reading-export__group" disabled={busy}>
              <legend className="field-label">{name}</legend>
              <label className="reading-export__all">
                <input type="checkbox" checked={fields.every(f => selected.has(f.id))}
                  onChange={(e) => change(fields.map(f => f.id), e.target.checked)} />
                全选本组
              </label>
              <div className="reading-filter__grid">
                {fields.map((field) => (
                  <label key={field.id} className="reading-export__choice">
                    <input type="checkbox" checked={selected.has(field.id)}
                      onChange={(e) => change([field.id], e.target.checked)} />
                    {field.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {error && <p role="alert" className="auth-message--error">{error}</p>}
          <button className="button button--ink" disabled={busy || selected.size === 0}>
            {busy ? "生成中…" : "下载 CSV"}
          </button>
        </form>
      </section>
    </main>
  );
}
