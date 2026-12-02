"use client";
import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Flag, Laugh, Share2, ThumbsUp, Trash2 } from "lucide-react";
import { toggleReaction, toggleSave, reportMeme, deleteOwnMeme } from "@/actions/community";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Label, Select, Textarea } from "@/components/ui/input";
import { errorMessage } from "@/lib/error-message";
import { cn, compactNumber } from "@/lib/utils";

interface Props {
  memeId: string;
  title: string;
  likes: number;
  laughs: number;
  liked: boolean;
  laughed: boolean;
  saved: boolean;
  authed: boolean;
  isOwner: boolean;
  isDemo?: boolean;
}

export function MemeActions({ memeId, title, likes, laughs, liked, laughed, saved, authed, isOwner, isDemo }: Props) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [, start] = useTransition();
  const [state, setState] = useOptimistic(
    { likes, laughs, liked, laughed, saved },
    (s, a: "like" | "laugh" | "save") =>
      a === "like" ? { ...s, liked: !s.liked, likes: s.likes + (s.liked ? -1 : 1) }
      : a === "laugh" ? { ...s, laughed: !s.laughed, laughs: s.laughs + (s.laughed ? -1 : 1) }
      : { ...s, saved: !s.saved },
  );
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const needLogin = () => {
    router.push(`/login?next=${encodeURIComponent(`/meme/${memeId}`)}`);
  };

  function react(kind: "like" | "laugh") {
    if (isDemo) return;
    if (!authed) return needLogin();
    start(async () => {
      setState(kind);
      const r = await toggleReaction({ memeId, kind });
      if (!r.ok) toast(errorMessage(t, r.error), "error");
      router.refresh();
    });
  }
  function save() {
    if (isDemo) return;
    if (!authed) return needLogin();
    start(async () => {
      setState("save");
      const r = await toggleSave(memeId);
      if (!r.ok) toast(errorMessage(t, r.error), "error");
      router.refresh();
    });
  }
  async function share() {
    const url = `${location.origin}/meme/${memeId}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast(t.memes.linkCopied);
      }
    } catch { /* user cancelled */ }
  }
  async function submitReport() {
    setBusy(true);
    const r = await reportMeme({ memeId, reason, details });
    setBusy(false);
    if (r.ok) { toast(t.memes.reportSent); setReportOpen(false); setDetails(""); }
    else toast(r.error === "duplicate" ? t.memes.reportAlready : errorMessage(t, r.error), "error");
  }
  async function confirmDelete() {
    setBusy(true);
    const r = await deleteOwnMeme(memeId);
    setBusy(false);
    if (r.ok) router.replace("/");
    else toast(errorMessage(t, r.error), "error");
    setDeleteOpen(false);
  }

  const pill = (active: boolean, tone: string) =>
    cn("h-11 gap-2 rounded-2xl px-4", active ? tone + " text-charcoal" : "");

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button variant="outline" aria-pressed={state.liked} onClick={() => react("like")} className={pill(state.liked, "!bg-lime")}>
        <ThumbsUp key={String(state.liked)} className={cn("size-5", state.liked && "burst fill-current")} />
        <span>{t.memes.like}</span>
        <span className="tabular-nums">{compactNumber(state.likes, lang)}</span>
      </Button>
      <Button variant="outline" aria-pressed={state.laughed} onClick={() => react("laugh")} className={pill(state.laughed, "!bg-coral")}>
        <Laugh key={String(state.laughed)} className={cn("size-5", state.laughed && "burst")} />
        <span>{t.memes.laugh}</span>
        <span className="tabular-nums">{compactNumber(state.laughs, lang)}</span>
      </Button>
      <Button variant="outline" aria-pressed={state.saved} onClick={save} className={pill(state.saved, "!bg-purple !text-white")}>
        <Bookmark key={String(state.saved)} className={cn("size-5", state.saved && "burst fill-current")} />
        <span>{state.saved ? t.memes.saved : t.memes.save}</span>
      </Button>
      <Button variant="outline" onClick={share} className="h-11 gap-2 rounded-2xl px-4">
        <Share2 className="size-5" />
        <span>{t.memes.share}</span>
      </Button>
      {!isDemo && (
        <Button variant="ghost" onClick={() => (authed ? setReportOpen(true) : needLogin())} className="h-11 gap-2 rounded-2xl px-3 text-muted">
          <Flag className="size-5" />
          <span className="sr-only sm:not-sr-only">{t.memes.report}</span>
        </Button>
      )}
      {isOwner && !isDemo && (
        <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="h-11 gap-2 rounded-2xl px-3 text-coral">
          <Trash2 className="size-5" />
          <span className="sr-only sm:not-sr-only">{t.memes.deleteMeme}</span>
        </Button>
      )}

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title={t.memes.reportTitle}>
        <p className="mb-4 text-sm text-muted">{t.memes.reportBody}</p>
        <div className="space-y-4">
          <div>
            <Label htmlFor="reason">{t.memes.reportReason}</Label>
            <Select id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {Object.entries(t.memes.reportReasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="details">{t.memes.reportDetails}</Label>
            <Textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={400} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReportOpen(false)}>{t.common.cancel}</Button>
            <Button variant="danger" disabled={busy} onClick={submitReport}>{t.memes.report}</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={deleteOpen} title={t.memes.deleteMeme} message={t.memes.confirmDeleteMeme} pending={busy} confirmLabel={t.common.delete} onConfirm={confirmDelete} onCancel={() => setDeleteOpen(false)} />
    </div>
  );
}
