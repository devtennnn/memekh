"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { changePassword, deleteAccount, updateAvatar, updateProfile } from "@/actions/settings";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { fmt } from "@/lib/i18n/config";
import { LangSwitcher } from "@/components/layout/lang-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { errorMessage } from "@/lib/error-message";
import type { Profile } from "@/types/database";

const MAX_AVATAR = 1024 * 1024;

export function SettingsForm({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState({ username: profile.username, displayName: profile.display_name, bio: profile.bio });
  const [pw, setPw] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delName, setDelName] = useState("");

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await updateProfile(values);
      if (r.ok) { toast(t.settings.saved); router.refresh(); } else toast(errorMessage(t, r.error), "error");
    });
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return toast(t.studio.imageInvalid, "error");
    if (file.size > MAX_AVATAR) return toast(t.studio.imageTooLarge, "error");
    setUploading(true);
    try {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const r = await updateAvatar(path);
      if (!r.ok) throw new Error(r.error);
      toast(t.settings.saved);
      router.refresh();
    } catch {
      toast(t.studio.uploadFailed, "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="sticker space-y-5 p-5 sm:p-7">
        <h2 className="text-xl font-black">{t.settings.profile}</h2>
        <div className="flex items-center gap-4">
          <Avatar profile={profile} size={72} />
          <div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onAvatar} aria-label={t.settings.changeAvatar} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading && <Loader2 className="size-4 animate-spin" />}{t.settings.changeAvatar}
            </Button>
            <p className="mt-1 text-xs text-muted">{t.settings.avatarHint}</p>
          </div>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div><Label htmlFor="username">{t.auth.username}</Label><Input id="username" value={values.username} onChange={(e) => setValues({ ...values, username: e.target.value.toLowerCase() })} pattern="[a-z0-9_]{3,24}" required /><p className="mt-1 text-xs text-muted">{t.auth.usernameHint}</p></div>
          <div><Label htmlFor="dn">{t.auth.displayName}</Label><Input id="dn" value={values.displayName} onChange={(e) => setValues({ ...values, displayName: e.target.value })} maxLength={50} required /></div>
          <div><Label htmlFor="bio">{t.settings.bio}</Label><Textarea id="bio" value={values.bio} onChange={(e) => setValues({ ...values, bio: e.target.value })} maxLength={300} /><p className="mt-1 text-xs text-muted">{t.settings.bioHint}</p></div>
          <Button type="submit" disabled={pending}>{pending && <Loader2 className="size-4 animate-spin" />}{t.common.save}</Button>
        </form>
      </section>

      <section className="sticker space-y-4 p-5 sm:p-7">
        <h2 className="text-xl font-black">{t.settings.account}</h2>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await changePassword(pw);
              if (r.ok) { setPw(""); toast(t.auth.resetDone); } else toast(errorMessage(t, r.error), "error");
            });
          }}
        >
          <div className="flex-1"><Label htmlFor="npw">{t.settings.newPassword}</Label><Input id="npw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} maxLength={72} autoComplete="new-password" required /></div>
          <Button type="submit" variant="outline" disabled={pending || pw.length < 8}>{t.settings.updatePassword}</Button>
        </form>
      </section>

      <section className="sticker flex flex-wrap items-center gap-5 p-5 sm:p-7">
        <h2 className="w-full text-xl font-black">{t.settings.appearance}</h2>
        <div className="flex items-center gap-3"><span className="font-bold">{t.settings.language}</span><LangSwitcher /></div>
        <div className="flex items-center gap-3"><span className="font-bold">{t.settings.theme}</span><ThemeToggle /></div>
      </section>

      <section className="sticker space-y-3 border-coral p-5 sm:p-7">
        <h2 className="text-xl font-black text-coral">{t.settings.dangerZone}</h2>
        <p className="text-sm text-muted">{t.settings.deleteAccountBody}</p>
        <Button variant="danger" onClick={() => setDelOpen(true)}>{t.settings.deleteAccount}</Button>
      </section>

      <Modal open={delOpen} onClose={() => setDelOpen(false)} title={t.settings.deleteAccount}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await deleteAccount(delName); // redirects on success
              if (r && !r.ok) toast(errorMessage(t, r.error), "error");
            });
          }}
        >
          <p className="text-sm text-muted">{t.settings.deleteAccountBody}</p>
          <div>
            <Label htmlFor="delname">{fmt(t.settings.deleteTypeUsername, { username: profile.username })}</Label>
            <Input id="delname" value={delName} onChange={(e) => setDelName(e.target.value)} autoComplete="off" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDelOpen(false)}>{t.common.cancel}</Button>
            <Button type="submit" variant="danger" disabled={pending || delName.trim().toLowerCase() !== profile.username.toLowerCase()}>
              {pending && <Loader2 className="size-4 animate-spin" />}{t.settings.deleteConfirmBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
