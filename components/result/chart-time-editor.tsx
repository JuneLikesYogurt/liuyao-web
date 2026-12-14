"use client";

import { useState, type FormEvent } from "react";
import { formatDisplayDateTime } from "@/lib/cast-datetime";

type ChartTime = {
  date: string | null;
  month: string | null;
  day: string | null;
  xunkong: string | null;
};

export function ChartTimeEditor({ id, timing }: { id: string; timing: ChartTime }) {
  const hasDate = timing.date != null;
  const [date, setDate] = useState(() => hasDate ? formatDisplayDateTime(timing.date).replace(" ", "T") : "");
  const [month, setMonth] = useState(timing.month ?? "");
  const [day, setDay] = useState(timing.day ?? "");
  const [xunkong, setXunkong] = useState(timing.xunkong ?? "");
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const formattedDate = date.replace("T", " ");
      const payload = hasDate
        ? { date: formattedDate.length === 16 ? `${formattedDate}:00` : formattedDate }
        : { month, day, xunkong };
      const response = await fetch(`/api/history/${encodeURIComponent(id)}/chart`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        setError(response.status === 400 ? "请核对起卦时间或干支，并确认旬空与日辰相符。" : "更正失败，请重试。");
        return;
      }
      window.location.reload();
    } catch {
      setError("更正失败，请重试。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="chart-time-editor">
      <summary className="button button--outline">更正起卦时间</summary>
      <form onSubmit={(event) => void submit(event)} onChange={() => {
        setConfirming(false);
        setError("");
      }}>
        <fieldset className="real-feedback__timing" disabled={saving}>
          {hasDate ? (
            <label className="field-wrap">
              <span className="field-label">公历时间（北京时间）</span>
              <input className="field" type="datetime-local" step={1} required value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
          ) : (
            <>
              <label className="field-wrap">
                <span className="field-label">月支或月柱</span>
                <input className="field" value={month} maxLength={2} required onChange={(event) => setMonth(event.target.value)} />
              </label>
              <label className="field-wrap">
                <span className="field-label">日支或日柱</span>
                <input className="field" value={day} maxLength={2} required onChange={(event) => {
                  setDay(event.target.value);
                  setXunkong("");
                }} />
              </label>
              <label className="field-wrap">
                <span className="field-label">旬空</span>
                <input className="field" value={xunkong} maxLength={2} required={day.trim().length === 1}
                  placeholder={day.trim().length === 1 ? "只填日支时必填" : "留空自动推导"}
                  onChange={(event) => setXunkong(event.target.value)} />
              </label>
            </>
          )}
          {confirming && <p role="status">保存后将重新排盘，并清除旧分数、趋势及旧逐爻应验。正式用神和本卦反馈会保留。</p>}
          {error && <p role="alert" className="auth-message--error">{error}</p>}
          <div className="feedback-choices">
            <button className="button button--ink" type="submit">
              {saving ? "保存中…" : confirming ? "确认更正" : "核对更正"}
            </button>
            {confirming && <button className="button button--ghost" type="button" onClick={() => setConfirming(false)}>取消</button>}
          </div>
        </fieldset>
      </form>
    </details>
  );
}
