"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, Loader2, Plus, Vote } from "lucide-react";
import { submitToBattle, voteInBattle } from "@/actions/battles";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { errorMessage } from "@/lib/error-message";
import { fmt } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import type { LeaderboardRow } from "@/types/database";

interface MyMeme { id: string; title: string; image_url: string; thumbnail_url: string | null }

export function BattleArena({
  battleId, entries, open, ended, authed, viewerId, votedMemeId, enteredMemeId, myMemes,
}: {
  battleId: string; entries: LeaderboardRow[]; open: boolean; ended: boolean; authed: boolean; viewerId?: string;
  votedMemeId: string | null; enteredMemeId: string | null; myMemes: MyMeme[];
}) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const total = entries.reduce((n, e) => n + e.votes, 0);
  const top = entries[0]?.votes ?? 0;

  function vote(memeId: string) {
    setPendingId(memeId);
    start(async () => {
      const r = await voteInBattle({ battleId, memeId });
      if (r.ok) toast(t.battle.voteCast); else toast(errorMessage(t, r.error), "error");
      setPendingId(null);
      router.refresh();
    });
  }
  function enter(memeId: string) {
    start(async () => {
      const r = await submitToBattle({ battleId, memeId });
      if (r.ok) { toast(t.battle.submitted); setSubmitOpen(false); } else toast(errorMessage(t, r.error), "error");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-black">{t.battle.leaderboard}</h2>
        {open && (authed ? (
          enteredMemeId ? <span className="text-sm font-bold text-muted">{t.battle.alreadyEntered}</span>
          : <Button variant="accent" onClick={() => setSubmitOpen(true)}><Plus className="size-4" />{t.battle.submit}</Button>
        ) : <Link href={`/login?next=${encodeURIComponent(`/battle/${battleId}`)}`} className={buttonVariants({ variant: "primary", size: "sm" })}>{t.battle.loginToVote}</Link>)}
      </div>

      {entries.length === 0 ? (
        <p className="sticker p-8 text-center text-muted">{t.battle.noEntries}</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e, i) => {
            const mine = e.user_id === viewerId;
            const voted = votedMemeId === e.meme_id;
            const share = total ? Math.round((e.votes / total) * 100) : 0;
            return (
              <li key={e.meme_id} className={cn("sticker overflow-hidden", i === 0 && ended && "ring-4 ring-lime")}>
                <div className="relative">
                  <Link href={`/meme/${e.meme_id}`} className="relative block aspect-square overflow-hidden border-b-2 border-ink bg-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.thumbnail_url ?? e.image_url} alt={e.title} loading="lazy" className="size-full object-cover" />
                  </Link>
                  <span className="absolute left-2 top-2 flex size-9 items-center justify-center rounded-full border-2 border-ink bg-lime text-sm font-black text-charcoal">
                    {i === 0 ? <Crown className="size-4" /> : i + 1}
                  </span>
                </div>
                <div className="space-y-2.5 p-3">
                  <h3 className="line-clamp-1 font-extrabold">{e.title}</h3>
                  <Link href={`/profile/${e.username}`} className="flex items-center gap-2 text-sm text-muted hover:underline"><Avatar profile={e} size={22} />@{e.username}</Link>
                  <div>
                    <div className="mb-1 flex justify-between text-sm font-bold"><span>{fmt(t.battle.votes, { n: e.votes })}</span><span className="text-muted">{share}%</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full border-2 border-ink bg-soft"><div className="h-full bg-purple transition-all" style={{ width: `${top ? (e.votes / top) * 100 : 0}%` }} /></div>
                  </div>
                  {open && (
                    <Button
                      className="w-full" variant={voted ? "accent" : "primary"}
                      disabled={!authed || pending || !!votedMemeId || mine}
                      title={mine ? t.battle.cannotVoteOwn : votedMemeId && !voted ? t.battle.alreadyVoted : undefined}
                      onClick={() => vote(e.meme_id)}
                    >
                      {pendingId === e.meme_id ? <Loader2 className="size-4 animate-spin" /> : <Vote className="size-4" />}
                      {voted ? t.battle.voted : mine ? t.battle.cannotVoteOwn : t.battle.vote}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title={t.battle.submit}>
        <p className="mb-4 text-sm text-muted">{t.battle.submitBody}</p>
        {myMemes.length === 0 ? (
          <div className="space-y-3 text-center">
            <p>{t.battle.noMemesToSubmit}</p>
            <Link href="/create" className={buttonVariants({ variant: "accent" })}>{t.battle.createOne}</Link>
          </div>
        ) : (
          <ul className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto p-1">
            {myMemes.map((m) => (
              <li key={m.id}>
                <button disabled={pending} onClick={() => enter(m.id)} className="block w-full overflow-hidden rounded-xl border-2 border-ink hover:ring-4 hover:ring-primary" title={m.title}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumbnail_url ?? m.image_url} alt={m.title} loading="lazy" className="aspect-square w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
