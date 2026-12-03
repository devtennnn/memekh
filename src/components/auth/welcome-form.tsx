"use client";
import { useRef, useState, useTransition } from "react";
import { Camera, Check, Loader2 } from "lucide-react";
import { completeOnboarding, skipOnboarding } from "@/actions/onboarding";
import { updateAvatar } from "@/actions/settings";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-message";
import { cn } from "@/lib/utils";
import type { Category, Profile, TopCreator } from "@/types/database";

const MAX_AVATAR = 1024 * 1024;

export function WelcomeForm({ profile, categories, creators }: { profile: Profile; categories: Category[]; creators: TopCreator[] }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [interests, setInterests] = useState<string[]>([]);
  const [follow, setFollow] = useState<string[]>([]);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) return toast(t.studio.imageInvalid, "error");
    if (f.size > MAX_AVATAR) return toast(t.studio.imageTooLarge, "error");
    setUploading(true);
    try {
      const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await createClient().storage.from("avatars").upload(path, f, { contentType: f.type });
      if (error) throw error;
      const r = await updateAvatar(path);
      if (!r.ok) throw new Error(r.error);
      setAvatar(URL.createObjectURL(f));
    } catch { toast(t.studio.uploadFailed, "error"); }
    finally { setUploading(false); }
  }

  const chip = (on: boolean) => cn("rounded-full border-2 border-ink px-4 py-2 text-sm font-bold transition", on ? "bg-lime text-charcoal shadow-pop-sm" : "bg-card hover:bg-soft");

  return (
    <div className="space-y-8">
      <section className="sticker space-y-4 p-5 sm:p-7">
        <div><h2 className="text-xl font-black">{t.welcome.interestsTitle}</h2><p className="text-sm text-muted">{t.welcome.interestsHint}</p></div>
        <div className="flex flex-wrap gap-2.5">
          {categories.map((c) => {
            const on = interests.includes(c.slug);
            return (
              <button key={c.id} type="button" aria-pressed={on} className={chip(on)} onClick={() => toggle(interests, setInterests, c.slug, 8)}>
                {on && <Check className="mr-1 inline size-4" />}{lang === "km" ? (c.name_km ?? c.name) : c.name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="sticker flex flex-wrap items-center gap-5 p-5 sm:p-7">
        <Avatar profile={avatar ? { ...profile, avatar_url: avatar } : profile} size={72} />
        <div className="space-y-1">
          <h2 className="text-xl font-black">{t.welcome.avatarTitle}</h2>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onAvatar} aria-label={t.settings.changeAvatar} />
          <Button variant="outline" size="sm" onClick={() => file.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}{t.settings.changeAvatar}
          </Button>
          <p className="text-xs text-muted">{t.settings.avatarHint}</p>
        </div>
      </section>

      {creators.length > 0 && (
        <section className="sticker space-y-4 p-5 sm:p-7">
          <div><h2 className="text-xl font-black">{t.welcome.followTitle}</h2><p className="text-sm text-muted">{t.welcome.followHint}</p></div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {creators.map((c) => {
              const on = follow.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(follow, setFollow, c.id, 12)}
                    className={cn("flex w-full items-center gap-3 rounded-2xl border-2 border-ink p-3 text-start transition", on ? "bg-lime/50" : "bg-card hover:bg-soft")}>
                    <Avatar profile={c} size={40} />
                    <span className="min-w-0 flex-1"><b className="block truncate">{c.display_name || c.username}</b><span className="text-xs text-muted">@{c.username}</span></span>
                    <span className="text-sm font-black">{on ? t.profile.unfollow : t.profile.follow}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="ghost" size="lg" disabled={pending} onClick={() => start(async () => { const r = await skipOnboarding(); if (r && !r.ok) toast(errorMessage(t, r.error), "error"); })}>{t.welcome.skip}</Button>
        <Button size="lg" disabled={pending} onClick={() => start(async () => { const r = await completeOnboarding({ interests, follow }); if (r && !r.ok) toast(errorMessage(t, r.error), "error"); })}>
          {pending && <Loader2 className="size-5 animate-spin" />}{t.welcome.finish}
        </Button>
      </div>
    </div>
  );
}
