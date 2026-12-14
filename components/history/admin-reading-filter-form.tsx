"use client";

import { DIZHI_12 } from "@/lib/dizhi";
import { formatReadingSource } from "@/lib/reading-source";
import { adminReadingFilters } from "@/lib/admin-reading-filters";

const INPUTS = [
  ["title", "标题", "search", 255], ["user_id", "用户编号", "number", undefined],
  ["day_ganzhi", "日干支", "text", 2]
] as const;
const SELECTS = [
  { name: "date_presence", label: "公历", options: { missing: "无公历时间", present: "有公历时间" } },
  { name: "month_branch", label: "月支", options: Object.fromEntries(DIZHI_12.map(b => [b, b])) },
  { name: "source", label: "来源", options: Object.fromEntries(
    ["web_cast", "web_entry", "import_self", "import_classic", "manual"].map(s => [s, formatReadingSource(s)])) },
  { name: "fulfilled", label: "整卦应验", options: { true: "已应验", false: "未应验", unknown: "未判断" } }
];

export function AdminReadingFilterForm({ query, onApply }: {
  query: string;
  onApply: (filters: URLSearchParams) => void;
}) {
  const current = new URLSearchParams(query);

  return (
    <form className="reading-filter" onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      onApply(adminReadingFilters({ get: (key) => String(values.get(key) ?? "") }));
    }}>
      <div className="reading-filter__grid">
        <div className="reading-filter__time" role="group" aria-labelledby="reading-filter-time">
          <span id="reading-filter-time" className="field-label">起卦时间：</span>
          <input name="date_from" className="field" type="date" aria-label="起卦时间开始"
            defaultValue={current.get("date_from") ?? ""} />
          <span className="reading-filter__time-separator" aria-hidden="true">–</span>
          <input name="date_to" className="field" type="date" aria-label="起卦时间结束"
            defaultValue={current.get("date_to") ?? ""} />
        </div>
        {INPUTS.map(([name, label, type, max]) => (
          <label className="field-wrap" key={name}>
            <span className="field-label">{label}</span>
            <input name={name} className="field" type={type} maxLength={max}
              min={type === "number" ? 1 : undefined} max={type === "number" ? 2147483647 : undefined}
              defaultValue={current.get(name) ?? ""} />
          </label>
        ))}
        {SELECTS.map(({ name, label, options }) => (
          <div className="field-wrap" key={name}>
            <label className="field-label" htmlFor={`reading-filter-${name}`}>{label}</label>
            <select id={`reading-filter-${name}`} name={name} className="field" defaultValue={current.get(name) ?? ""}>
              <option value="">全部</option>
              {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="feedback-choices">
        <button className="button button--ink" type="submit">应用筛选</button>
        <button className="button button--ghost" type="reset" onClick={() => onApply(new URLSearchParams())}>重置筛选</button>
      </div>
    </form>
  );
}
