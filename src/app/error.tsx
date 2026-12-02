"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-16 text-center">
      <div className="text-7xl" aria-hidden>💥</div>
      <h1 className="text-3xl font-black">{t.errorPage.title}</h1>
      <p className="text-muted">{t.errorPage.body}</p>
      {error.digest && <code className="rounded bg-soft px-2 py-1 text-xs">ref: {error.digest}</code>}
      <Button variant="primary" size="lg" onClick={reset}>{t.common.retry}</Button>
    </div>
  );
}
