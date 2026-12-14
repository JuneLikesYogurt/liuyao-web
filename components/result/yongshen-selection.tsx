"use client";

import { useState } from "react";
import { yaoWeiLabel } from "@/lib/yao-wei";

const LINES = [1, 2, 3, 4, 5, 6];

export function YongshenSelection({ id, initial }: { id: string; initial: number[] }) {
  const [selected, setSelected] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/history/${encodeURIComponent(id)}/yongshen`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ selected_yongshen: selected })
      });
      if (!response.ok) throw new Error("保存用神失败，请重试");
      setSaved(selected);
      setMessage("用神已保存");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "保存用神失败，请重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <fieldset className="real-feedback__timing" disabled={saving}>
      <legend className="field-label">正式用神</legend>
      <p>{saved.length ? `已选：${saved.map(yaoWeiLabel).join("、")}` : "尚未选择用神"}</p>
      <div className="feedback-choices">
        {LINES.map((yao) => (
          <button key={yao} type="button" className="choice" aria-pressed={selected.includes(yao)}
            onClick={() => {
              setMessage("");
              setSelected((current) => current.includes(yao)
                ? current.filter((line) => line !== yao)
                : [...current, yao].sort((a, b) => a - b));
            }}
          >
            {yaoWeiLabel(yao)}
          </button>
        ))}
      </div>
      <button className="button button--outline real-feedback__small" type="button"
        disabled={selected.join("|") === saved.join("|")} onClick={() => void save()}>
        {saving ? "保存中…" : "保存用神"}
      </button>
      {message && <span role="status">{message}</span>}
    </fieldset>
  );
}
