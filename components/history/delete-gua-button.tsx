"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteGuaButton({
  id,
  title,
  loginNext,
  returnTo,
  onDeleted,
  appearance = "default"
}: {
  id: number | string;
  title?: string | null;
  loginNext: string;
  returnTo?: "/history" | "/admin/history";
  onDeleted?: () => void;
  appearance?: "default" | "text";
}) {
  const router = useRouter();
  const pending = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = title?.trim() || "无标题";

  async function remove() {
    if (pending.current || !window.confirm(`确定删除「${label}」？删除后无法恢复。`)) return;

    pending.current = true;
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(`/api/history/${encodeURIComponent(String(id))}`, {
        method: "DELETE"
      });
      if (response.status === 401) {
        router.replace(`/login?next=${encodeURIComponent(loginNext)}`);
        return;
      }
      if (response.status === 403) {
        setError("无权删除此卦例");
        return;
      }
      if (response.status === 404 || response.ok) {
        if (returnTo) router.replace(returnTo);
        onDeleted?.();
        return;
      }
      setError("删除失败，请稍后重试");
    } catch {
      setError("删除失败，请稍后重试");
    } finally {
      pending.current = false;
      setDeleting(false);
    }
  }

  return (
    <div className="delete-gua">
      <button
        type="button"
        className={appearance === "text" ? "delete-gua__text" : "button button--danger delete-gua__button"}
        aria-label={`删除卦例「${label}」`}
        disabled={deleting}
        onClick={() => void remove()}
      >
        {deleting ? "删除中…" : "删除"}
      </button>
      {error ? <p role="alert" className="auth-message--error">{error}</p> : null}
    </div>
  );
}
