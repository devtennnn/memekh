"use client";
import { useEffect, useRef } from "react";
import { Button } from "./button";
import { useI18n } from "@/components/providers/i18n-provider";

/** Accessible modal built on the native <dialog>. Used for every destructive action. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger = true,
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      onClick={(e) => e.target === ref.current && onCancel()}
      className="sticker m-auto w-[min(92vw,26rem)] bg-card p-0 text-foreground backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-3 p-6">
        <h2 className="text-lg font-extrabold">{title}</h2>
        {message && <p className="text-muted">{message}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={pending}>
            {confirmLabel ?? t.common.confirm}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
