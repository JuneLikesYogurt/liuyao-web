"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { GuaFeedbackPanel } from "@/components/result/gua-feedback-panel";
import type { GuaYaoRow } from "@/components/result/gua-module";
import { ResultPanGrid } from "@/components/result/result-pan-grid";
import {
  countFeedbackCharacters,
  FEEDBACK_TEXT_LIMIT,
  fetchCountYongshen,
  saveResultFeedback,
  type GuaFeedbackFields,
  type YongshenRecord
} from "@/lib/api";
import { useYongshenTrendSelection } from "@/components/result/yongshen-trend-context";
import { YongshenSelection } from "@/components/result/yongshen-selection";

type MovingRow = {
  isMoving: boolean;
  benguaIsYang: boolean;
  showArrow: boolean;
};

function recordsByYao(records: YongshenRecord[] | undefined) {
  const map = new Map<number, YongshenRecord>();
  for (const row of records ?? []) {
    if (row.yongshen >= 1 && row.yongshen <= 6) {
      map.set(row.yongshen, row);
    }
  }
  return map;
}

export function BenGuaYongShenClient({
  liuyaoId,
  initialSelectedYongshen,
  initialFeedback,
  initialYongshenRecords,
  liushouLabels,
  benLines,
  bianLines,
  hasBian,
  movingRows,
  benName,
  bianName
}: {
  liuyaoId: string;
  initialSelectedYongshen: number[];
  initialFeedback: GuaFeedbackFields;
  initialYongshenRecords?: YongshenRecord[] | null;
  liushouLabels: string[];
  benLines: GuaYaoRow[];
  bianLines: GuaYaoRow[];
  hasBian: boolean;
  movingRows: MovingRow[];
  benName: string;
  bianName: string;
}) {
  const initialRecordMap = useMemo(
    () => recordsByYao(initialYongshenRecords ?? undefined),
    [initialYongshenRecords]
  );

  const [outcomeYao, setOutcomeYao] = useState<number | null>(null);
  const [calculations, setCalculations] = useState<Record<number, true | string>>({});
  const pending = useRef(new Set<number>());
  const [feedbackEdits, setFeedbackEdits] = useState<Record<number, boolean | null>>({});
  const [feedback, setFeedback] = useState(initialFeedback);
  const feedbackTooLong = [feedback.gua_analysis, feedback.prediction_result, feedback.actual_result]
    .some((value) => countFeedbackCharacters(value) > FEEDBACK_TEXT_LIMIT);
  const [recordMap, setRecordMap] = useState(initialRecordMap);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { setSelection } = useYongshenTrendSelection();

  const current = outcomeYao == null ? undefined : recordMap.get(outcomeYao);
  const calculation = outcomeYao == null ? undefined : calculations[outcomeYao];
  const calcLoading = calculation === true;
  const calcError = typeof calculation === "string" ? calculation : null;
  const countValue = current?.count_value ?? null;
  const feedbackCorrect = outcomeYao != null && outcomeYao in feedbackEdits
    ? feedbackEdits[outcomeYao]
    : current?.feedback_correct ?? null;

  useEffect(() => {
    setSelection({ yao: outcomeYao, countValue, calcLoading });
  }, [outcomeYao, countValue, calcLoading, setSelection]);

  const liuqinForYao = (yaoPos: number) =>
    benLines.find((r) => r.yaoPos === yaoPos)?.liuqin ?? "—";

  const runCountYongshen = async (yao: number) => {
    if (pending.current.has(yao)) return;
    pending.current.add(yao);
    setCalculations((prev) => ({ ...prev, [yao]: true }));
    try {
      const value = await fetchCountYongshen({ liuyaoId, yongshen: yao });
      setRecordMap((prev) => {
        const next = new Map(prev);
        next.set(yao, {
          yongshen: yao,
          count_value: value,
          feedback_correct: prev.get(yao)?.feedback_correct ?? null,
          feedback_time: prev.get(yao)?.feedback_time ?? null
        });
        return next;
      });
      setCalculations((prev) => {
        const next = { ...prev };
        delete next[yao];
        return next;
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "计算失败";
      setCalculations((prev) => ({ ...prev, [yao]: message }));
    } finally {
      pending.current.delete(yao);
    }
  };

  const handleBenYaoClick = (yao: number) => {
    setOutcomeYao(yao);
    if (!recordMap.has(yao)) void runCountYongshen(yao);
  };

  const handleSaveFeedback = async () => {
    if (feedbackTooLong || saving) return;
    const canSaveYongshenFeedback =
      outcomeYao != null && countValue != null && !calcLoading;
    setSaving(true);
    setSaveError(null);
    try {
      await saveResultFeedback({
        liuyaoId,
        yongshen: canSaveYongshenFeedback ? outcomeYao : 0,
        feedback_correct: canSaveYongshenFeedback ? feedbackCorrect : null,
        feedback
      });
      if (canSaveYongshenFeedback && outcomeYao != null && countValue != null) {
        setRecordMap((prev) => {
          const next = new Map(prev);
          next.set(outcomeYao, {
            yongshen: outcomeYao,
            count_value: countValue,
            feedback_correct: feedbackCorrect,
            feedback_time: new Date().toISOString()
          });
          return next;
        });
      }
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section
        className="real-pan__sheet"
        data-liuyao-id={liuyaoId}
      >
        <ResultPanGrid
          liushouLabels={liushouLabels}
          benName={benName}
          benLines={benLines}
          hasBian={hasBian}
          movingRows={movingRows}
          bianName={bianName}
          bianLines={bianLines}
          selectedYao={outcomeYao}
          onBenYaoClick={handleBenYaoClick}
        />
      </section>

      <GuaFeedbackPanel
        formalSelection={<YongshenSelection id={liuyaoId} initial={initialSelectedYongshen} />}
        yongshen={outcomeYao}
        liuqin={outcomeYao != null ? liuqinForYao(outcomeYao) : undefined}
        countValue={countValue}
        calcLoading={calcLoading}
        calcError={calcError}
        feedbackCorrect={feedbackCorrect}
        feedback={feedback}
        feedbackTooLong={feedbackTooLong}
        saving={saving}
        saveError={saveError}
        onFeedbackCorrectChange={(value) => {
          if (outcomeYao != null) setFeedbackEdits((prev) => ({ ...prev, [outcomeYao]: value }));
        }}
        onTextChange={(field, value) => {
          setFeedback((prev) => ({ ...prev, [field]: value === "" ? null : value }));
          setSaveError(null);
        }}
        onTimingChange={(field, value) => {
          setFeedback((prev) => ({ ...prev, [field]: value }));
          setSaveError(null);
        }}
        onRecalculate={() => { if (outcomeYao != null) void runCountYongshen(outcomeYao); }}
        onSave={handleSaveFeedback}
      />

    </>
  );
}
