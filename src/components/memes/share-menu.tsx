"use client";
import { useEffect, useRef, useState } from "react";
import { Link2, MessageCircle, Send, Share2 } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />
    </svg>
  );
}

/** Share to Facebook / Telegram / Messenger, copy link, or the native sheet. Links carry utm_source for attribution. */
export function ShareMenu({ memeId, title }: { memeId: string; title: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // deferred: browser-only capability checks (avoids hydration mismatch)
    void Promise.resolve().then(() => {
      setMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
      setCanNative(typeof navigator.share === "function");
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const url = (source: string) => `${location.origin}/meme/${memeId}?utm_source=${source}`;
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-soft";
  const openWin = (href: string) => { window.open(href, "_blank", "noopener,noreferrer"); setOpen(false); };

  return (
    <div ref={root} className="relative">
      <Button variant="outline" onClick={(e) => {
        // keep the 224px-wide menu inside the viewport
        const left = e.currentTarget.getBoundingClientRect().left;
        setShift(Math.max(0, left + 224 - (window.innerWidth - 8)));
        setOpen((o) => !o);
      }} aria-haspopup="menu" aria-expanded={open} className="h-11 gap-2 rounded-2xl px-4">
        <Share2 className="size-5" /><span>{t.memes.share}</span>
      </Button>
      {open && (
        <div role="menu" style={{ transform: `translateX(-${shift}px)` }} className="sticker absolute left-0 top-14 z-40 w-56 p-1.5">
          <button role="menuitem" className={item} onClick={() => openWin(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url("facebook"))}`)}>
            <FacebookIcon className="size-4" />{t.memes.shareFacebook}
          </button>
          {mobile && (
            <button role="menuitem" className={item} onClick={() => { location.href = `fb-messenger://share/?link=${encodeURIComponent(url("messenger"))}`; setOpen(false); }}>
              <MessageCircle className="size-4" />{t.memes.shareMessenger}
            </button>
          )}
          <button role="menuitem" className={item} onClick={() => openWin(`https://t.me/share/url?url=${encodeURIComponent(url("telegram"))}&text=${encodeURIComponent(title)}`)}>
            <Send className="size-4" />{t.memes.shareTelegram}
          </button>
          <button role="menuitem" className={item} onClick={async () => { try { await navigator.clipboard.writeText(url("copy")); toast(t.memes.linkCopied); } catch { toast(t.errors.server, "error"); } setOpen(false); }}>
            <Link2 className="size-4" />{t.memes.copyLink}
          </button>
          {canNative && (
            <button role="menuitem" className={item} onClick={async () => { setOpen(false); try { await navigator.share({ title, url: url("native") }); } catch { /* cancelled */ } }}>
              <Share2 className="size-4" />{t.memes.shareMore}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
