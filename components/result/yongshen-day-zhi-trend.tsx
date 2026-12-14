"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import { useYongshenTrendSelection } from "@/components/result/yongshen-trend-context";
import { yaoWeiLabel } from "@/lib/yao-wei";
import {
  fetchCountYongshenGrid,
  type CountYongshenGridResult
} from "@/lib/api";
import {
  DIZHI_12,
  dizhiIndex,
  sliceMonthRow,
  zhiGridIndex
} from "@/lib/dizhi";

const Y_MIN = -1;
const Y_MAX = 1;
const Y_TICKS = [-1, -0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 1] as const;
/** 半轴上 0–0.5 所占比例，让靠近零的分数还能拉开。 */
const Y_INNER_SHARE = 0.72;
const SVG_H = 300;
const PLOT_INSET_Y = 36;

function clampY(v: number): number {
  return Math.max(Y_MIN, Math.min(Y_MAX, v));
}

function yUnit(v: number): number {
  const c = clampY(v);
  const a = Math.abs(c);
  const s = c < 0 ? -1 : 1;
  if (a <= 0.5) return s * (a / 0.5) * Y_INNER_SHARE;
  return s * (Y_INNER_SHARE + ((a - 0.5) / 0.5) * (1 - Y_INNER_SHARE));
}

function valueToY(v: number): number {
  const innerH = SVG_H - 2 * PLOT_INSET_Y;
  return PLOT_INSET_Y + innerH * (1 - (yUnit(v) + 1) / 2);
}

function formatTick(tick: number): string {
  if (Object.is(tick, -0) || tick === 0) return "0";
  if (Math.abs(tick) === 1) return String(tick);
  return tick.toFixed(1);
}

/** 用已有色阶类，近零再开方，避免 144 格都贴在零色上。 */
function heatClass(v: number): string {
  const c = clampY(v);
  const t = Math.sign(c) * Math.sqrt(Math.abs(c));
  if (t <= -0.75) return "heat-n3";
  if (t <= -0.5) return "heat-n2";
  if (t <= -0.18) return "heat-n1";
  if (t < 0.18) return "heat-0";
  if (t < 0.5) return "heat-p1";
  if (t < 0.75) return "heat-p2";
  return "heat-p3";
}

function formatCount(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return "—";
  return String(Number(v.toFixed(4)));
}

function Heatmap({
  values,
  currentMonthIndex,
  currentDayIndex,
  selectedMonthIndex,
  selectedDayIndex,
  onSelect,
  onSelectMonth
}: {
  values: number[];
  currentMonthIndex: number;
  currentDayIndex: number;
  selectedMonthIndex: number;
  selectedDayIndex: number;
  onSelect: (monthIndex: number, dayIndex: number) => void;
  onSelectMonth: (monthIndex: number) => void;
}) {
  return (
    <div
      className="heatmap"
      role="grid"
      aria-label="热力图，行是月支，列是日支"
    >
      <span className="heat-label trend-axis-unit" aria-hidden="true">月</span>
      {DIZHI_12.map((zhi, di) => (
        <span
          key={`col-${zhi}`}
          className={
            di === selectedDayIndex ? "heat-label is-current" : "heat-label"
          }
        >
          {zhi}
        </span>
      ))}
      {DIZHI_12.map((monthZhi, mi) => (
        <HeatmapRow
          key={monthZhi}
          monthZhi={monthZhi}
          monthIndex={mi}
          values={values}
          currentMonthIndex={currentMonthIndex}
          currentDayIndex={currentDayIndex}
          selectedMonthIndex={selectedMonthIndex}
          selectedDayIndex={selectedDayIndex}
          onSelect={onSelect}
          onSelectMonth={onSelectMonth}
        />
      ))}
    </div>
  );
}

function HeatmapRow({
  monthZhi,
  monthIndex,
  values,
  currentMonthIndex,
  currentDayIndex,
  selectedMonthIndex,
  selectedDayIndex,
  onSelect,
  onSelectMonth
}: {
  monthZhi: string;
  monthIndex: number;
  values: number[];
  currentMonthIndex: number;
  currentDayIndex: number;
  selectedMonthIndex: number;
  selectedDayIndex: number;
  onSelect: (monthIndex: number, dayIndex: number) => void;
  onSelectMonth: (monthIndex: number) => void;
}) {
  const isLineMonth = monthIndex === selectedMonthIndex;
  return (
    <>
      <button
        type="button"
        className={
          isLineMonth
            ? "heat-label heat-label--row is-current"
            : "heat-label heat-label--row"
        }
        aria-pressed={isLineMonth}
        aria-label={`查看月支${monthZhi}折线`}
        onClick={() => onSelectMonth(monthIndex)}
      >
        {monthZhi}
      </button>
      {DIZHI_12.map((dayZhi, di) => {
        const v = values[zhiGridIndex(monthIndex, di)] ?? 0;
        const isBengua =
          monthIndex === currentMonthIndex && di === currentDayIndex;
        const isSelected =
          monthIndex === selectedMonthIndex && di === selectedDayIndex;
        return (
          <button
            key={`${monthZhi}-${dayZhi}`}
            type="button"
            className={[
              "trend-cell",
              heatClass(v),
              isSelected ? "is-selected" : "",
              isBengua ? "is-bengua" : ""
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={`月支${monthZhi}、日支${dayZhi}、计数 ${formatCount(v)}${isBengua ? "，本卦" : ""}`}
            aria-pressed={isSelected}
            data-bengua={isBengua ? "true" : undefined}
            data-value={String(v)}
            title={`${monthZhi}月 × ${dayZhi}日 ${formatCount(v)}`}
            onClick={() => onSelect(monthIndex, di)}
          />
        );
      })}
    </>
  );
}

function LineChart({
  values,
  monthZhi,
  selectedDayIndex,
  benguaDayIndex,
  onSelectDay
}: {
  values: number[];
  monthZhi: string;
  selectedDayIndex: number;
  benguaDayIndex: number;
  onSelectDay: (dayIndex: number) => void;
}) {
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotWidth, setPlotWidth] = useState(0);

  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    setPlotWidth(plot.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => {
      setPlotWidth(entry.contentRect.width);
    });
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);

  // 每个折线点放在对应热力格的中心，两图共用左轴留白和十二个等宽列。
  const dayWidth = plotWidth / DIZHI_12.length;
  const points = values.map((v, i) => ({
    x: dayWidth * (i + 0.5),
    y: valueToY(v),
    v,
    zhi: DIZHI_12[i]
  }));
  const yTop = valueToY(Y_MAX);
  const yBottom = valueToY(Y_MIN);
  const y0 = valueToY(0);
  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="chart-frame">
      <ol className="chart-y-axis" aria-label="纵轴">
        {[...Y_TICKS].reverse().map((tick) => (
          <li
            key={tick}
            className={
              tick === 0
                ? "is-zero"
                : Math.abs(tick) === 1 || Math.abs(tick) === 0.5
                  ? "is-mark"
                  : "is-tenth"
            }
            style={{ top: `${(valueToY(tick) / SVG_H) * 100}%` }}
          >
            {formatTick(tick)}
          </li>
        ))}
      </ol>
      <div ref={plotRef} className="chart-plot" style={{ height: SVG_H }}>
        {plotWidth > 0 ? (
          <svg
            className="line-chart"
            viewBox={`0 0 ${plotWidth} ${SVG_H}`}
            width={plotWidth}
            height={SVG_H}
            role="group"
            aria-label={`${monthZhi}月十二日支用神计数折线`}
          >
            <line
              className="chart-axis"
              x1={0}
              x2={0}
              y1={yTop}
              y2={yBottom}
            />
            {Y_TICKS.map((tick) => {
              if (tick === 0) return null;
              const y = valueToY(tick);
              const endTick = Math.abs(tick) === 1;
              return (
                <line
                  key={tick}
                  className={
                    endTick
                      ? "chart-grid-line"
                      : "chart-grid-line chart-grid-line--minor"
                  }
                  x1={0}
                  x2={plotWidth}
                  y1={y}
                  y2={y}
                />
              );
            })}
            <line
              className="chart-zero"
              x1={0}
              x2={plotWidth}
              y1={y0}
              y2={y0}
            />
            <polyline className="chart-path" points={polyline} />
            {points.map((p, i) => {
              const isBengua = i === benguaDayIndex;
              const isSelected = i === selectedDayIndex;
              return (
                <g key={p.zhi}>
                  {isBengua ? (
                    <circle className="chart-bengua-ring" cx={p.x} cy={p.y} r={6.5} />
                  ) : null}
                  {isSelected ? (
                    <>
                      <circle className="chart-focus" cx={p.x} cy={p.y} r={6} />
                      <circle className="chart-focus chart-focus--outer" cx={p.x} cy={p.y} r={9.5} />
                    </>
                  ) : null}
                  <circle
                    className={
                      isBengua ? "chart-point is-bengua" : "chart-point"
                    }
                    cx={p.x}
                    cy={p.y}
                    r={isBengua ? 3.6 : 2.1}
                    pointerEvents="none"
                  />
                  <text
                    className={
                      isBengua ? "is-bengua" : isSelected ? "is-selected" : undefined
                    }
                    x={p.x}
                    y={SVG_H - 12}
                    textAnchor="middle"
                    fontSize="11"
                  >
                    {p.zhi}
                  </text>
                  <rect
                    x={i * dayWidth}
                    y={yTop}
                    width={dayWidth}
                    height={SVG_H - yTop}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.zhi} ${formatCount(p.v)}${isBengua ? "，本卦日支" : ""}`}
                    aria-pressed={isSelected}
                    className="chart-hit"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onSelectDay(i)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelectDay(i);
                      }
                    }}
                  />
                </g>
              );
            })}
          </svg>
        ) : null}
      </div>
      <span className="trend-axis-unit trend-axis-unit--day" aria-hidden="true">日</span>
    </div>
  );
}

export function YongshenDayZhiTrend({ liuyaoId }: { liuyaoId: string }) {
  const { selection } = useYongshenTrendSelection();
  const { yao, countValue, calcLoading } = selection;
  const [payload, setPayload] = useState<CountYongshenGridResult | null>(null);
  const [payloadKey, setPayloadKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const requests = useRef(new Map<string, Promise<CountYongshenGridResult>>());

  const requestKey =
    yao != null && countValue != null ? `${liuyaoId}:${yao}:${countValue}` : null;

  useEffect(() => {
    if (requestKey == null || calcLoading || yao == null) return;
    const yongshen = yao;
    let cancelled = false;
    setLoading(true);
    setError(null);
    let request = requests.current.get(requestKey);
    if (!request) {
      request = fetchCountYongshenGrid({ liuyaoId, yongshen });
      requests.current.set(requestKey, request);
    }
    void request
      .then((result) => {
        if (cancelled) return;
        setPayload(result);
        setPayloadKey(requestKey);
        const mi = dizhiIndex(result.month_zhi);
        const di = dizhiIndex(result.current_day_zhi);
        setSelectedMonthIndex(mi >= 0 ? mi : 0);
        setSelectedDayIndex(di >= 0 ? di : 0);
      })
      .catch((e: unknown) => {
        if (requests.current.get(requestKey) === request) requests.current.delete(requestKey);
        if (cancelled) return;
        setPayload(null);
        setPayloadKey(null);
        setError(e instanceof Error ? e.message : "加载趋势失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, calcLoading, yao, liuyaoId]);

  const currentMonthIndex = payload ? dizhiIndex(payload.month_zhi) : -1;
  const currentDayIndex = payload ? dizhiIndex(payload.current_day_zhi) : -1;
  const lineValues = useMemo(
    () =>
      payload && selectedMonthIndex >= 0
        ? sliceMonthRow(payload.values, selectedMonthIndex)
        : [],
    [payload, selectedMonthIndex]
  );
  const matchingPayload = payload != null && payloadKey === requestKey;
  const selectedValue =
    payload && matchingPayload
      ? payload.values[zhiGridIndex(selectedMonthIndex, selectedDayIndex)]
      : undefined;
  const benguaValue =
    payload && matchingPayload && currentMonthIndex >= 0 && currentDayIndex >= 0
      ? payload.values[zhiGridIndex(currentMonthIndex, currentDayIndex)]
      : undefined;
  const selectedMonthZhi = DIZHI_12[selectedMonthIndex] ?? "—";
  const selectedDayZhi = DIZHI_12[selectedDayIndex] ?? "—";
  const showPrompt = yao == null || (countValue == null && !calcLoading);
  const showLoading = !showPrompt && (calcLoading || loading) && !matchingPayload;
  const showChart = !showPrompt && matchingPayload && lineValues.length === 12;

  return (
    <section className="detail-section real-trend" id="trend" data-detail-section>
      <div className="detail-section__head trend-section-head">
        <div>
          <p className="page-kicker">时势</p>
          <h2 className="section-title">日月地支趋势</h2>
          {yao != null && <p>当前爻位：{yaoWeiLabel(yao)}</p>}
        </div>
      </div>

      {showPrompt ? (
        <p className="trend-empty">{yao == null ? "请点选本卦任一爻" : "此爻暂无趋势数据"}</p>
      ) : showLoading ? (
        <p className="trend-empty">加载中…</p>
      ) : error && !showChart ? (
        <p className="trend-empty trend-empty--error">{error}</p>
      ) : showChart && payload ? (
        <>
          <div className="trend-shell real-trend__charts">
            <div className="trend-panel">
              <LineChart
                values={lineValues}
                monthZhi={selectedMonthZhi}
                selectedDayIndex={selectedDayIndex}
                benguaDayIndex={
                  selectedMonthIndex === currentMonthIndex
                    ? currentDayIndex
                    : -1
                }
                onSelectDay={setSelectedDayIndex}
              />
            </div>
            <div className="trend-panel">
              <Heatmap
                values={payload.values}
                currentMonthIndex={currentMonthIndex}
                currentDayIndex={currentDayIndex}
                selectedMonthIndex={selectedMonthIndex}
                selectedDayIndex={selectedDayIndex}
                onSelect={(mi, di) => {
                  setSelectedMonthIndex(mi);
                  setSelectedDayIndex(di);
                }}
                onSelectMonth={setSelectedMonthIndex}
              />
              <span className="trend-axis-unit trend-axis-unit--day" aria-hidden="true">日</span>
              <div className="heat-legend">
                <span>收敛</span>
                <i className="legend-swatch heat-n3" />
                <i className="legend-swatch heat-n1" />
                <i className="legend-swatch heat-0" />
                <i className="legend-swatch heat-p1" />
                <i className="legend-swatch heat-p3" />
                <span>增强</span>
              </div>
            </div>
          </div>
          <p className="trend-caption">
            <span>当前位置</span>
            <strong>
              月支 {selectedMonthZhi} · 日支 {selectedDayZhi}
            </strong>
            <strong data-selected-value={selectedValue ?? ""}>
              {formatCount(selectedValue)}
            </strong>
            {benguaValue != null ? (
              <em data-bengua-value={benguaValue}>
                本卦 {payload.month_zhi}月{payload.current_day_zhi}日{" "}
                {formatCount(benguaValue)}
              </em>
            ) : null}
          </p>
        </>
      ) : (
        <p className="trend-empty">加载中…</p>
      )}
    </section>
  );
}
