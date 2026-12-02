"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { markAllNotificationsRead } from "@/actions/notifications";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";

/** Marks everything read a few seconds after the list was actually viewed, plus a manual button. */
export function MarkRead({ unread }: { unread: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = () => start(async () => { await markAllNotificationsRead(); router.refresh(); });
  useEffect(() => {
    if (!unread) return;
    const id = setTimeout(() => { void markAllNotificationsRead().then(() => router.refresh()); }, 4000);
    return () => clearTimeout(id);
  }, [unread, router]);
  if (!unread) return null;
  return <Button variant="outline" size="sm" onClick={run} disabled={pending}><CheckCheck className="size-4" />{t.notifications.markAll}</Button>;
}
