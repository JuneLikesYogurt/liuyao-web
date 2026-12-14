"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import {
  countFeedbackCharacters,
  FEEDBACK_TEXT_LIMIT,
  type FeedbackTextField,
  type FeedbackTimingField,
  type FulfillmentTiming,
  type GuaFeedbackFields
} from "@/lib/api";
import { DIZHI_12 } from "@/lib/dizhi";
import { yaoWeiLabel } from "@/lib/yao-wei";

export function GuaFeedbackPanel({
  formalSelection,
  yongshen,
  liuqin,
  countValue,
  calcLoading,
  calcError,
  feedbackCorrect,
  feedback,
  feedbackTooLong,
  saving,
  saveError,
  onFeedbackCorrectChange,
  onTextChange,
  onTimingChange,
  onRecalculate,
  onSave
}: {
  formalSelection: ReactNode;
  yongshen: number | null;
  liuqin?: string;
  countValue: number | null;
  calcLoading: boolean;
  calcError: string | null;
  feedbackCorrect: boolean | null;
  feedback: GuaFeedbackFields;
  feedbackTooLong: boolean;
  saving?: boolean;
  saveError?: string | null;
  onFeedbackCorrectChange: (value: boolean | null) => void;
  onTextChange: (field: FeedbackTextField, value: string) => void;
  onTimingChange: (field: FeedbackTimingField, value: FulfillmentTiming | null) => void;
  onRecalculate: () => void;
  onSave: () => void | Promise<void>;
}) {
  const showYongshenSection = yongshen != null;

  return (
    <>
      <FeedbackSlot slotId="yongshen-hint-slot">
        <section className="detail-section real-yongshen-hint" id="yongshen-hint">
          <div className="detail-section__head">
            <div>
              <p className="page-kicker">观爻取用</p>
              <h2 className="section-title">用神提示</h2>
            </div>
          </div>
          {formalSelection}
          {showYongshenSection ? (
            <div className="real-yongshen-hint__body">
              <p className="real-feedback__current">
                当前爻位：{yaoWeiLabel(yongshen)} · {liuqin ?? "—"}
              </p>
              <div className="real-feedback__count">
                <span>
                  计数：
                  {calcLoading ? (
                    "计算中…"
                  ) : calcError ? (
                    <span className="auth-message--error">{calcError}</span>
                  ) : countValue != null ? (
                    <strong>{countValue}</strong>
                  ) : (
                    "—"
                  )}
                </span>
                <button
                  className="button button--outline real-feedback__small"
                  type="button"
                  disabled={calcLoading}
                  onClick={onRecalculate}
                >
                  重新计算
                </button>
              </div>
            </div>
          ) : (
            <p className="trend-empty">点选本卦任一爻，查看该爻的计数和趋势。</p>
          )}
        </section>
      </FeedbackSlot>
      <FeedbackSlot slotId="yongshen-feedback-slot">
        <section className="detail-section real-feedback" id="feedback">
          <div className="detail-section__head">
            <div>
              <p className="page-kicker">回看留记</p>
              <h2 className="section-title">本卦反馈</h2>
            </div>
          </div>

          <div className="real-feedback__body">
            <FeedbackText
              field="gua_analysis"
              label="卦象分析"
              value={feedback.gua_analysis}
              onChange={onTextChange}
            />
            <FeedbackText
              field="prediction_result"
              label="预测结果"
              value={feedback.prediction_result}
              onChange={onTextChange}
            />
            <FeedbackTiming
              label="预测应期"
              value={feedback.predicted_timing}
              onChange={(value) => onTimingChange("predicted_timing", value)}
            />
            <FeedbackText
              field="actual_result"
              label="应验结果"
              value={feedback.actual_result}
              onChange={onTextChange}
            />
            <FeedbackTiming
              label="实际应期"
              value={feedback.actual_timing}
              onChange={(value) => onTimingChange("actual_timing", value)}
            />

            {showYongshenSection ? (
              <div>
                <p className="field-label">是否应验</p>
                <div className="feedback-choices">
                  <button
                    className="choice"
                    type="button"
                    aria-pressed={feedbackCorrect === true}
                    onClick={() => onFeedbackCorrectChange(true)}
                  >
                    是
                  </button>
                  <button
                    className="choice"
                    type="button"
                    aria-pressed={feedbackCorrect === false}
                    onClick={() => onFeedbackCorrectChange(false)}
                  >
                    否
                  </button>
                  <button
                    className="button button--ghost real-feedback__small"
                    type="button"
                    disabled={feedbackCorrect === null}
                    onClick={() => onFeedbackCorrectChange(null)}
                  >
                    清除
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="real-feedback__foot">
            {saveError ? (
              <p className="auth-message auth-message--error">{saveError}</p>
            ) : null}
            <button
              className="button button--ink"
              type="button"
              disabled={saving || calcLoading || feedbackTooLong}
              onClick={() => void onSave()}
            >
              {saving ? "保存中…" : "保存反馈"}
            </button>
          </div>
        </section>
      </FeedbackSlot>
    </>
  );
}

function FeedbackText({
  field,
  label,
  value,
  onChange
}: {
  field: FeedbackTextField;
  label: string;
  value: string | null;
  onChange: (field: FeedbackTextField, value: string) => void;
}) {
  const id = `gua-feedback-${field}`;
  const count = countFeedbackCharacters(value);
  const tooLong = count > FEEDBACK_TEXT_LIMIT;

  return (
    <div className="field-wrap">
      <label htmlFor={id} className="field-label">{label}</label>
      <textarea
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(field, event.target.value)}
        rows={4}
        className="field real-feedback__textarea"
        aria-invalid={tooLong}
        aria-describedby={`${id}-count`}
      />
      <small id={`${id}-count`} className={tooLong ? "auth-message--error" : undefined}>
        {count} / {FEEDBACK_TEXT_LIMIT}{tooLong ? "，请缩短内容" : ""}
      </small>
    </div>
  );
}

const TIMING_FIELDS = [
  ["year", "年"],
  ["month", "月"],
  ["day", "日"],
  ["hour", "时"]
] as const;

function FeedbackTiming({
  label,
  value,
  onChange
}: {
  label: string;
  value: FulfillmentTiming | null;
  onChange: (value: FulfillmentTiming | null) => void;
}) {
  const timing = value ?? { year: null, month: null, day: null, hour: null };

  return (
    <fieldset className="real-feedback__timing">
      <legend className="field-label">{label}</legend>
      <div className="real-feedback__timing-fields">
        {TIMING_FIELDS.map(([field, unit]) => (
          <label key={field} className="field-wrap">
            <span className="field-label">{unit}</span>
            <select
              className="field"
              value={timing[field] ?? ""}
              onChange={(event) => {
                const next = { ...timing, [field]: event.target.value || null };
                onChange(Object.values(next).some(Boolean) ? next : null);
              }}
            >
              <option value="">未选</option>
              {DIZHI_12.map((branch) => <option key={branch}>{branch}</option>)}
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FeedbackSlot({
  slotId,
  children
}: {
  slotId: string;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setSlot(document.getElementById(slotId));
  }, [slotId]);

  if (!slot) return null;
  return createPortal(children, slot);
}
