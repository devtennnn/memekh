"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { publishMeme } from "@/actions/memes";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Confetti } from "@/components/ui/confetti";
import { errorMessage } from "@/lib/error-message";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/types/database";

export interface PublishBlobs { image: Blob; thumb: Blob; ext: "png" | "webp" | "jpg" }

export function PublishDialog({
  open, onClose, categories, userId, configured, makeBlobs,
}: { open: boolean; onClose: () => void; categories: Category[]; userId: string | null; configured: boolean; makeBlobs: () => Promise<PublishBlobs> }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState<"km" | "en">(lang);
  const [busy, setBusy] = useState(false);
  const [party, setParty] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !title.trim()) return;
    setBusy(true);
    const uploaded: string[] = [];
    try {
      const { image, thumb, ext } = await makeBlobs();
      const supabase = createClient();
      const id = crypto.randomUUID();
      const imagePath = `${userId}/${id}.${ext}`;
      const thumbPath = `${userId}/${id}-thumb.webp`;
      const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      const up1 = await supabase.storage.from("memes").upload(imagePath, image, { contentType: mime, cacheControl: "31536000" });
      if (up1.error) throw up1.error;
      uploaded.push(imagePath);
      const up2 = await supabase.storage.from("memes").upload(thumbPath, thumb, { contentType: thumb.type || "image/webp", cacheControl: "31536000" });
      if (up2.error) throw up2.error;
      uploaded.push(thumbPath);
      const r = await publishMeme({ title, categoryId: category || null, language, imagePath, thumbPath });
      if (!r.ok) {
        await supabase.storage.from("memes").remove(uploaded); // don't leave orphan files behind
        toast(errorMessage(t, r.error), "error");
        return;
      }
      toast(t.studio.published);
      setParty(true);
      setTimeout(() => router.push(`/meme/${r.data!.id}`), 1100);
    } catch {
      toast(t.studio.uploadFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    {party && <Confetti />}
    <Modal open={open} onClose={onClose} title={t.studio.publishTitle}>
      {!configured ? (
        <p className="text-sm font-semibold">{t.common.notConfigured}</p>
      ) : !userId ? (
        <div className="space-y-4">
          <p className="font-semibold">{t.studio.loginToPublish}</p>
          <Link href="/login?next=/create" className={buttonVariants({ variant: "primary" })}>{t.nav.login}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="pt">{t.studio.memeTitle}</Label><Input id="pt" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder={t.studio.memeTitlePlaceholder} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="pc">{t.studio.memeCategory}</Label>
              <Select id="pc" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">{t.common.uncategorized}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{lang === "km" ? (c.name_km ?? c.name) : c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="pl">{t.studio.memeLanguage}</Label>
              <Select id="pl" value={language} onChange={(e) => setLanguage(e.target.value as "km" | "en")}>
                <option value="km">{t.common.languageKm}</option>
                <option value="en">{t.common.languageEn}</option>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted">{t.legal.guidelines[0]} · <Link className="underline" href="/guidelines">{t.footer.guidelines}</Link></p>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !title.trim()}>
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            {busy ? t.studio.publishing : t.studio.publishNow}
          </Button>
        </form>
      )}
    </Modal>
    </>
  );
}
