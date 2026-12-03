"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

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
import { yaoWeiLabel } from "@/lib/yao-wei";
import { useYongshenTrendSelection } from "@/components/result/yongshen-trend-context";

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

  const [selectedYao, setSelectedYao] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcomeYao, setOutcomeYao] = useState<number | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [countValue, setCountValue] = useState<number | null>(null);
  const [feedbackCorrect, setFeedbackCorrect] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState(initialFeedback);
  const feedbackTooLong = [feedback.gua_analysis, feedback.prediction_result, feedback.actual_result]
    .some((value) => countFeedbackCharacters(value) > FEEDBACK_TEXT_LIMIT);
  const [recordMap, setRecordMap] = useState(initialRecordMap);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const confirmSubmitLock = useRef(false);
  const { setSelection } = useYongshenTrendSelection();

  useEffect(() => {
    setSelection({
      yao: outcomeYao,
      countValue,
      calcLoading
    });
  }, [outcomeYao, countValue, calcLoading, setSelection]);

  const liuqinForYao = (yaoPos: number) =>
    benLines.find((r) => r.yaoPos === yaoPos)?.liuqin ?? "—";

  const applyYongshenSelection = (yao: number) => {
    const record = recordMap.get(yao);
    setSelectedYao(yao);
    setOutcomeYao(yao);
    setCalcError(null);
    setSaveError(null);
    if (record) {
      setCountValue(record.count_value);
      setFeedbackCorrect(record.feedback_correct ?? null);
    } else {
      setCountValue(null);
      setFeedbackCorrect(null);
    }
  };

  const runCountYongshen = async (yao: number) => {
    if (confirmSubmitLock.current) return;
    confirmSubmitLock.current = true;
    setOutcomeYao(yao);
    setSelectedYao(yao);
    setCalcError(null);
    setSaveError(null);
    setCalcLoading(true);
    try {
      const value = await fetchCountYongshen({ liuyaoId, yongshen: yao });
      const existingFeedback =
        recordMap.get(yao)?.feedback_correct ?? null;
      setCountValue(value);
      setFeedbackCorrect(existingFeedback);
      setRecordMap((prev) => {
        const next = new Map(prev);
        const existing = next.get(yao);
        next.set(yao, {
          yongshen: yao,
          count_value: value,
          feedback_correct: existing?.feedback_correct ?? null,
          feedback_time: existing?.feedback_time ?? null
        });
        return next;
      });
    } catch (e) {
      setCalcError(e instanceof Error ? e.message : "计算失败");
    } finally {
      setCalcLoading(false);
      confirmSubmitLock.current = false;
    }
  };

  const handleBenYaoClick = (yaoPos: number) => {
    const record = recordMap.get(yaoPos);
    if (record) {
      applyYongshenSelection(yaoPos);
      return;
    }
    setSelectedYao(yaoPos);
    setConfirmOpen(true);
  };

  const handleConfirmCancel = () => {
    setConfirmOpen(false);
    setSelectedYao(outcomeYao);
  };

  const handleConfirmOk = async () => {
    if (selectedYao == null) return;
    setConfirmOpen(false);
    await runCountYongshen(selectedYao);
  };

  const handleRecalculate = () => {
    if (outcomeYao == null) return;
    void runCountYongshen(outcomeYao);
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

  const dialogLiuqin =
    selectedYao != null ? liuqinForYao(selectedYao) : "—";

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
          selectedYao={selectedYao}
          onBenYaoClick={handleBenYaoClick}
        />
      </section>

      <GuaFeedbackPanel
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
        onFeedbackCorrectChange={setFeedbackCorrect}
        onTextChange={(field, value) => {
          setFeedback((prev) => ({ ...prev, [field]: value === "" ? null : value }));
          setSaveError(null);
        }}
        onTimingChange={(field, value) => {
          setFeedback((prev) => ({ ...prev, [field]: value }));
          setSaveError(null);
        }}
        onRecalculate={handleRecalculate}
        onSave={handleSaveFeedback}
      />

      {confirmOpen && selectedYao != null ? (
        <ConfirmLayer onCancel={handleConfirmCancel}>
          <section
            className="ritual-dialog real-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="yongshen-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="ritual-dialog__seal" aria-hidden="true">定</span>
            <p className="page-kicker">观爻取用</p>
            <h2 id="yongshen-confirm-title">确认用神</h2>
            <p>
              是否以「{yaoWeiLabel(selectedYao)} · {dialogLiuqin}」为用神进行计算？
            </p>
            <div className="ritual-dialog__actions">
              <button className="button button--ghost" type="button" onClick={handleConfirmCancel}>
                取消
              </button>
              <button
                className="button button--ink"
                type="button"
                disabled={calcLoading}
                onClick={() => void handleConfirmOk()}
              >
                确认
              </button>
            </div>
          </section>
        </ConfirmLayer>
      ) : null}
    </>
  );
}

function ConfirmLayer({
  onCancel,
  children
}: {
  onCancel: () => void;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useLayoutEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return createPortal(
    <div className="ritual-dialog-layer" onClick={onCancel}>
      {children}
    </div>,
    document.body
  );
}
