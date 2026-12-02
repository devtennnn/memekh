"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { errorMessage } from "@/lib/error-message";
import type { ActionResult } from "@/lib/action-result";

/** Button that (optionally) asks for confirmation, runs a bound server action, toasts the outcome and refreshes. */
export function ConfirmAction({
  action, label, confirmTitle, confirmMessage, variant = "outline", size = "sm", danger = true, children,
}: {
  action: () => Promise<ActionResult<unknown>>;
  label: string;
  confirmTitle?: string;
  confirmMessage?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  danger?: boolean;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const r = await action();
      setOpen(false);
      if (r.ok) { toast(t.admin.saved); router.refresh(); } else toast(errorMessage(t, r.error), "error");
    });
  return (
    <>
      <Button variant={variant} size={size} disabled={pending} onClick={() => (confirmTitle ? setOpen(true) : run())}>{children}{label}</Button>
      {confirmTitle && <ConfirmDialog open={open} title={confirmTitle} message={confirmMessage} confirmLabel={label} danger={danger} pending={pending} onConfirm={run} onCancel={() => setOpen(false)} />}
    </>
  );
}
