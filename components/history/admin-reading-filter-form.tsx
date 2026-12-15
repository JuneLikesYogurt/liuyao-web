"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { DIZHI_12 } from "@/lib/dizhi";
import { formatReadingSource } from "@/lib/reading-source";
import { adminReadingFilters } from "@/lib/admin-reading-filters";

const INPUTS = [
  ["title", "标题", 255], ["name", "用户名称", 64]
] as const;
const BRANCHES = Object.fromEntries(DIZHI_12.map(branch => [branch, branch]));
const SELECTS = [
  { name: "month_branch", label: "月支", options: BRANCHES },
  { name: "day_branch", label: "日支", options: BRANCHES },
  { name: "source", label: "来源", options: Object.fromEntries(
    ["web_cast", "web_entry", "import_self", "import_classic", "manual"].map(s => [s, formatReadingSource(s)])) },
  { name: "fulfilled", label: "是否应验", options: { true: "已应验", false: "未应验", unknown: "未判断" } }
];

export function AdminReadingFilterForm({ query, onApply }: {
  query: string;
  onApply: (filters: URLSearchParams) => void;
}) {
  const current = new URLSearchParams(query);
  const formId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="admin-reading-filters">
      <button ref={toggle} type="button" className="admin-reading-filters__toggle"
        aria-expanded={expanded} aria-controls={formId} onClick={() => setExpanded(!expanded)}>
        <span>筛选</span>
        {!expanded && current.size > 0 && <span className="admin-reading-filters__count">已应用 {current.size} 项</span>}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <form id={formId} key={query} aria-label="筛选卦例" className="admin-reading-filters__form"
        data-expanded={expanded} onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          onApply(adminReadingFilters({ get: (key) => String(values.get(key) ?? "") }));
          setExpanded(false);
          toggle.current?.focus();
        }}>
        <div className="admin-reading-filters__grid">
          <div className="field-wrap admin-reading-filters__time" role="group" aria-labelledby={`${formId}-time`}>
            <span id={`${formId}-time`} className="field-label">起卦时间：</span>
            <div className="admin-reading-filters__dates">
              <input name="date_from" className="field" type="date" aria-label="起卦时间开始"
                defaultValue={current.get("date_from") ?? ""} />
              <span aria-hidden="true">–</span>
              <input name="date_to" className="field" type="date" aria-label="起卦时间结束"
                defaultValue={current.get("date_to") ?? ""} />
            </div>
          </div>
          {INPUTS.map(([name, label, max]) => (
            <label className="field-wrap" key={name}>
              <span className="field-label">{label}</span>
              <input name={name} className="field" type="search" maxLength={max}
                defaultValue={current.get(name) ?? ""} />
            </label>
          ))}
          {SELECTS.map(({ name, label, options }) => (
            <div className="field-wrap" key={name}>
              <label className="field-label" htmlFor={`${formId}-${name}`}>{label}</label>
              <select id={`${formId}-${name}`} name={name} className="field" defaultValue={current.get(name) ?? ""}>
                <option value="">全部</option>
                {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </div>
          ))}
        </div>
        <div className="admin-reading-filters__actions">
          <button className="button button--ink" type="submit">应用筛选</button>
          <button className="button button--ghost" type="reset" onClick={() => onApply(new URLSearchParams())}>重置筛选</button>
        </div>
      </form>
    </div>
  );
}
