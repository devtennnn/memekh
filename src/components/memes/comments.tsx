"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Send, Trash2 } from "lucide-react";
import { addComment, deleteComment } from "@/actions/community";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { errorMessage } from "@/lib/error-message";
import { timeAgo } from "@/lib/utils";

export interface CommentView {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
}

export function Comments({
  memeId, comments, viewerId, canModerate, authed, disabled,
}: { memeId: string; comments: CommentView[]; viewerId?: string; canModerate: boolean; authed: boolean; disabled?: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    start(async () => {
      const r = await addComment({ memeId, content: text });
      if (r.ok) { setText(""); router.refresh(); } else toast(errorMessage(t, r.error), "error");
    });
  }
  function remove(id: string) {
    start(async () => {
      const r = await deleteComment(id, memeId);
      if (r.ok) router.refresh(); else toast(errorMessage(t, r.error), "error");
    });
  }

  return (
    <section aria-labelledby="comments-h" className="space-y-5">
      <h2 id="comments-h" className="text-xl font-black">{t.memes.comments} <span className="text-muted">({comments.length})</span></h2>
      {disabled ? null : authed ? (
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} placeholder={t.memes.commentPlaceholder} aria-label={t.memes.commentPlaceholder} className="min-h-12 flex-1" />
          <Button type="submit" variant="primary" disabled={pending || !text.trim()} className="h-11 sm:self-start"><Send className="size-4" />{t.memes.postComment}</Button>
        </form>
      ) : (
        <div className="sticker flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm font-semibold">{t.memes.loginToInteract}</p>
          <Link href={`/login?next=${encodeURIComponent(`/meme/${memeId}`)}`} className={buttonVariants({ variant: "primary", size: "sm" })}>{t.memes.loginCta}</Link>
        </div>
      )}
      {comments.length === 0 ? (
        <p className="text-muted">{t.memes.noComments}</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="sticker flex gap-3 p-3.5 !shadow-none">
              {c.author && <Avatar profile={c.author} size={36} />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  {c.author ? <Link href={`/profile/${c.author.username}`} className="font-bold text-foreground hover:underline">{c.author.display_name || c.author.username}</Link> : <span>{t.common.anonymous}</span>}
                  <time dateTime={c.created_at}>{timeAgo(c.created_at, t)}</time>
                </div>
                {/* plain text node: React escapes it; whitespace-pre-wrap keeps line breaks */}
                <p className="mt-1 whitespace-pre-wrap break-words">{c.content}</p>
              </div>
              {(c.user_id === viewerId || canModerate) && (
                <button onClick={() => remove(c.id)} disabled={pending} aria-label={t.memes.deleteComment} title={t.memes.deleteComment} className="h-fit rounded-lg p-1.5 text-muted hover:bg-soft hover:text-coral">
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
