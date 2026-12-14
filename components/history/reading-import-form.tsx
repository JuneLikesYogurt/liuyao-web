"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type Issue = { row: number; sequence: string; reason: string };
type Preview = { batchId: number | null; validCount: number; issues: Issue[] };
type Receipt = { importedCount: number; issues: Issue[] };

export function ReadingImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    if (file.size > 512 * 1024) {
      setError("文件不可超过 512 KiB");
      return;
    }
    setBusy(true);
    setPreview(null);
    setReceipt(null);
    setError("");
    try {
      const result = await fetch("/api/admin/history/import/preview", { method: "POST", body: file });
      const data = await result.json().catch(() => null);
      if (!result.ok || !data) throw new Error(data?.error ?? "预检失败，请稍后重试。");
      setPreview(data as Preview);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "预检失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  async function confirm(batchId: number) {
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/admin/history/import/confirm", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ batchId })
      });
      const data = await result.json().catch(() => null);
      if (!result.ok || !data) throw new Error(data?.error ?? "导入失败，请稍后重试。");
      setReceipt(data as Receipt);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "导入失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  const issues = [...(preview?.issues ?? []), ...(receipt?.issues ?? [])].sort((a, b) => a.row - b.row);

  return (
    <main className="page page--narrow records-page">
      <header className="page-head"><h1 className="page-title">导入卦例</h1></header>
      <section className="detail-section">
        <div className="feedback-choices">
          <Link className="button button--ghost" href="/admin/history">返回卦例管理</Link>
          <a className="button button--outline" href="/api/admin/history/import/template">下载 CSV 模板</a>
        </div>
        <p>同一文件可录入自摇和古籍，每批最多 100 条、512 KiB。六爻从初爻到上爻。</p>
        <details>
          <summary>模板填写说明</summary>
          <p>title 为所问。source 可填自摇或古籍，古籍须填 source_ref（出处）。</p>
          <p>date 填北京时间。公历留空时须填 month_branch（月支）和 day_ganzhi（日干支），xunkong 可留空。</p>
          <p>yao_1 至 yao_6 填老阴、少阳、少阴、老阳或 0–3。正式用神可填 1|4，实际和预测应期的各列可选填一个地支。</p>
        </details>
        <form onSubmit={(event) => void upload(event)} className="real-feedback__body">
          <label className="field-wrap">
            <span className="field-label">选择 UTF-8 CSV</span>
            <input className="field" type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setPreview(null);
              setReceipt(null);
              setError("");
            }} />
          </label>
          <button className="button button--ink" disabled={!file || busy}>{busy ? "预检中…" : "预检"}</button>
        </form>
        {error && <p className="auth-message--error" role="alert">{error}</p>}
        {preview && (
          <section>
            <h2 className="section-title">{receipt ? "导入结果" : "预检结果"}</h2>
            <p role="status">{receipt ? `已导入 ${receipt.importedCount}` : `可导入 ${preview.validCount}`} 条，跳过 {issues.length} 条。</p>
            {issues.length > 0 && <ol>
              {issues.map((issue) => (
                <li key={issue.row}>第 {issue.row} 行{issue.sequence ? "（序号 " + issue.sequence + "）" : ""}：{issue.reason}</li>
              ))}
            </ol>}
            {!receipt && preview.batchId != null && <button className="button button--ink" type="button"
              disabled={busy} onClick={() => void confirm(preview.batchId!)}>
              {busy ? "导入中…" : `确认导入 ${preview.validCount} 条`}
            </button>}
          </section>
        )}
      </section>
    </main>
  );
}
