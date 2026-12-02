"use client";
import "@fontsource/anton/400.css";
import "@fontsource/bayon/400.css";
import "@fontsource/moul/400.css";
import "@fontsource/koulen/400.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2, Maximize, Redo2, RotateCcw, Send, Share2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CanvasStage } from "./canvas-stage";
import { TemplatePanel } from "./template-panel";
import { TextPanel } from "./text-panel";
import { PublishDialog, type PublishBlobs } from "./publish-dialog";
import { ensureFonts, wmFonts } from "@/lib/editor/fonts";
import { useHistory } from "@/lib/editor/history";
import { ImageLoadError, loadImageFromFile, loadImageFromUrl } from "@/lib/editor/image";
import { canvasToBlob, renderMeme } from "@/lib/editor/render";
import { makeLayer, type EditorImage, type TextLayer } from "@/lib/editor/types";
import { cn } from "@/lib/utils";
import type { Category, MemeTemplate } from "@/types/database";

const MAX_PUBLISH_BYTES = 4.5 * 1024 * 1024; // bucket limit is 5 MB

type Panel = "templates" | "text" | "style";

export function Studio({
  templates, categories, initialTemplateId, userId, configured,
}: { templates: MemeTemplate[]; categories: Category[]; initialTemplateId?: string; userId: string | null; configured: boolean }) {
  const { t, lang } = useI18n();
  const toast = useToast();

  const defaults = useCallback((): TextLayer[] => {
    const font = lang === "km" ? "bayon" : "anton";
    return [
      makeLayer({ text: t.studio.topText, y: 0.12, font, fontSize: lang === "km" ? 0.075 : 0.09 }),
      makeLayer({ text: t.studio.bottomText, y: 0.88, font, fontSize: lang === "km" ? 0.075 : 0.09 }),
    ];
  }, [lang, t]);

  const hist = useHistory<TextLayer[]>(defaults);
  const layers = hist.state;
  const [selectedId, setSelectedId] = useState<string | null>(() => layers[0]?.id ?? null);
  const [image, setImage] = useState<EditorImage | null>(null);
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<"image" | "export" | null>(templates.length ? "image" : null);
  const [zoom, setZoom] = useState(1);
  const [watermark, setWatermark] = useState(true);
  const [panel, setPanel] = useState<Panel>("templates");
  const [confirmReset, setConfirmReset] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const loadSeq = useRef(0);

  const selected = layers.find((l) => l.id === selectedId) ?? null;

  /* ───────── image loading ───────── */
  const showImageError = useCallback((e: unknown) => {
    const code = e instanceof ImageLoadError ? e.code : "failed";
    toast(code === "too_large" ? t.studio.imageTooLarge : code === "invalid" ? t.studio.imageInvalid : t.studio.imageFailed, "error");
  }, [t, toast]);

  const pickTemplate = useCallback(async (tpl: MemeTemplate) => {
    const seq = ++loadSeq.current;
    setLoading("image");
    try {
      const img = await loadImageFromUrl(tpl.image_url, tpl.title.replace(/\W+/g, "-").toLowerCase());
      if (seq !== loadSeq.current) return;
      setImage(img); setActiveUrl(tpl.image_url); setZoom(1);
    } catch (e) { showImageError(e); }
    finally { if (seq === loadSeq.current) setLoading(null); }
  }, [showImageError]);

  const upload = useCallback(async (file: File) => {
    const seq = ++loadSeq.current;
    setLoading("image");
    try {
      const img = await loadImageFromFile(file);
      if (seq !== loadSeq.current) return;
      setImage(img); setActiveUrl(null); setZoom(1);
    } catch (e) { showImageError(e); }
    finally { if (seq === loadSeq.current) setLoading(null); }
  }, [showImageError]);

  useEffect(() => {
    const first = templates.find((x) => x.id === initialTemplateId) ?? templates[0];
    // deferred one tick: kicks off the async load without a synchronous setState inside the effect body
    if (first) void Promise.resolve().then(() => pickTemplate(first));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ───────── layer operations ───────── */
  const patchLayer = useCallback((id: string, patch: Partial<TextLayer>, key?: string) => {
    hist.commit(layers.map((l) => (l.id === id ? { ...l, ...patch } : l)), key);
  }, [hist, layers]);

  const addLayer = () => {
    const n = makeLayer({ text: t.studio.topText.slice(0, 0) + "…", y: 0.5, font: selected?.font ?? (lang === "km" ? "bayon" : "anton"), fontSize: selected?.fontSize ?? 0.08 });
    n.text = "";
    hist.commit([...layers, n]);
    setSelectedId(n.id); setPanel("text");
  };
  const duplicateLayer = () => {
    if (!selected) return;
    const copy = { ...selected, id: makeLayer().id, x: Math.min(0.95, selected.x + 0.04), y: Math.min(0.95, selected.y + 0.06) };
    hist.commit([...layers, copy]);
    setSelectedId(copy.id);
  };
  const deleteLayer = () => {
    if (!selected) return;
    hist.commit(layers.filter((l) => l.id !== selected.id));
    setSelectedId(null);
  };
  const nudge = (dx: number, dy: number) => {
    if (!selected) return;
    patchLayer(selected.id, { x: Math.min(1, Math.max(0, selected.x + dx)), y: Math.min(1, Math.max(0, selected.y + dy)) }, `nudge:${selected.id}`);
  };
  const doReset = () => {
    const d = defaults();
    hist.reset(d); setSelectedId(d[0]?.id ?? null); setZoom(1); setConfirmReset(false);
  };

  /* ───────── global shortcuts (not while typing) ───────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SELECT")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) hist.redo(); else hist.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); hist.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hist]);

  /* ───────── export ───────── */
  const renderBlob = useCallback(async (type: string, quality?: number, maxEdge?: number): Promise<Blob> => {
    if (!image) throw new Error("no image");
    await ensureFonts(wmFonts(layers, watermark)); // Khmer + web fonts MUST be ready or the canvas silently falls back
    const canvas = document.createElement("canvas");
    const scale = maxEdge ? Math.min(1, maxEdge / Math.max(image.width, image.height)) : 1;
    renderMeme(canvas, image, layers, { scale, watermark }); // no selectedId → no editor chrome in the export
    return canvasToBlob(canvas, type, quality);
  }, [image, layers, watermark]);

  const fileName = () => `memekh-${image?.name ?? "meme"}-${Date.now().toString(36)}.png`;

  async function download() {
    setLoading("export");
    try {
      const blob = await renderBlob("image/png");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast(t.studio.downloaded);
    } catch { toast(t.studio.exportFailed, "error"); }
    finally { setLoading(null); }
  }

  async function share() {
    setLoading("export");
    try {
      const blob = await renderBlob("image/png");
      const file = new File([blob], fileName(), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "MEMEKH", text: t.common.tagline });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        toast(t.studio.shareUnsupported);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast(t.studio.exportFailed, "error");
    } finally { setLoading(null); }
  }

  const makePublishBlobs = useCallback(async (): Promise<PublishBlobs> => {
    let ext: PublishBlobs["ext"] = "png";
    let image = await renderBlob("image/png");
    if (image.size > MAX_PUBLISH_BYTES) { image = await renderBlob("image/webp", 0.92); ext = "webp"; }
    if (image.size > MAX_PUBLISH_BYTES) { image = await renderBlob("image/jpeg", 0.85); ext = "jpg"; }
    if (image.size > MAX_PUBLISH_BYTES) throw new Error("too big");
    const thumb = await renderBlob("image/webp", 0.8, 480).then((b) => (b.type === "image/webp" ? b : renderBlob("image/jpeg", 0.8, 480)));
    return { image, thumb, ext };
  }, [renderBlob]);

  const tabBtn = (id: Panel, label: string) => (
    <button key={id} onClick={() => setPanel(id)} aria-pressed={panel === id}
      className={cn("flex-1 rounded-xl border-2 border-ink px-3 py-2 text-sm font-extrabold", panel === id ? "bg-primary text-primary-fg shadow-pop-sm" : "bg-card")}>
      {label}
    </button>
  );
  const busy = loading !== null;

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)_21rem]">
      {/* templates (left on desktop) */}
      <section aria-label={t.studio.templates} className={cn("sticker order-3 p-4 lg:order-1 lg:block lg:self-start", panel === "templates" ? "block" : "hidden")}>
        <h2 className="mb-3 text-lg font-black">{t.studio.templates}</h2>
        <TemplatePanel templates={templates} categories={categories} activeUrl={activeUrl} onPick={(x) => { void pickTemplate(x); }} onUpload={(f) => { void upload(f); }} />
      </section>

      {/* stage */}
      <section aria-label={t.studio.title} className="order-1 min-w-0 space-y-3 lg:order-2">
        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label={t.studio.title}>
          <Button variant="outline" size="icon" onClick={hist.undo} disabled={!hist.canUndo} aria-label={t.studio.undo} title={`${t.studio.undo} (Ctrl+Z)`}><Undo2 className="size-5" /></Button>
          <Button variant="outline" size="icon" onClick={hist.redo} disabled={!hist.canRedo} aria-label={t.studio.redo} title={`${t.studio.redo} (Ctrl+Shift+Z)`}><Redo2 className="size-5" /></Button>
          <Button variant="outline" size="icon" onClick={() => setConfirmReset(true)} aria-label={t.studio.reset} title={t.studio.reset}><RotateCcw className="size-5" /></Button>
          <div className="mx-1 hidden h-6 w-px bg-ink/25 sm:block" />
          <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label={`${t.studio.zoom} −`}><ZoomOut className="size-5" /></Button>
          <span className="min-w-12 text-center text-sm font-bold tabular-nums" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label={`${t.studio.zoom} +`}><ZoomIn className="size-5" /></Button>
          <Button variant="outline" size="icon" onClick={() => setZoom(1)} aria-label={t.studio.fit} title={t.studio.fit}><Maximize className="size-5" /></Button>
        </div>

        <div className="relative">
          {image ? (
            <CanvasStage
              image={image} layers={layers} selectedId={selectedId} zoom={zoom} watermark={watermark} label={`${t.studio.title}: ${t.studio.dragHint}`}
              onSelect={(id) => { setSelectedId(id); if (id) setPanel((p) => (p === "templates" ? "text" : p)); }}
              onDragStart={hist.begin}
              onDrag={(id, x, y) => hist.live(layers.map((l) => (l.id === id ? { ...l, x, y } : l)))}
              onNudge={nudge}
              onDeleteSelected={deleteLayer}
            />
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-soft p-6 text-center font-bold text-muted">{t.studio.selectTemplate}</div>
          )}
          {busy && (
            <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-background/75 backdrop-blur-sm">
              <Loader2 className="size-9 animate-spin text-primary" />
              <span className="font-bold">{loading === "export" ? t.studio.exporting : t.studio.loadingImage}</span>
            </div>
          )}
        </div>
        <p className="text-center text-xs text-muted">{t.studio.dragHint}</p>
        <label className="flex cursor-pointer items-center justify-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} className="size-5 accent-[var(--primary)]" />
          {t.studio.watermark}
        </label>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="accent" size="lg" onClick={download} disabled={!image || busy} className="flex-1 sm:flex-none"><Download className="size-5" />{t.studio.downloadPng}</Button>
          <Button variant="outline" size="lg" onClick={share} disabled={!image || busy}><Share2 className="size-5" />{t.studio.sharePng}</Button>
          <Button variant="primary" size="lg" onClick={() => setPublishOpen(true)} disabled={!image || busy}><Send className="size-5" />{t.studio.publish}</Button>
        </div>
      </section>

      {/* text + style (right on desktop) */}
      <section className="order-2 space-y-4 lg:order-3 lg:self-start">
        <div className="flex gap-2 lg:hidden" role="tablist">
          {tabBtn("templates", t.studio.templates)}
          {tabBtn("text", t.studio.text)}
          {tabBtn("style", t.studio.style)}
        </div>
        <div className={cn("sticker p-4", panel === "text" ? "block" : "hidden", "lg:block")}>
          <h2 className="mb-3 text-lg font-black">{t.studio.text}</h2>
          <TextPanel mode="text" layers={layers} selected={selected} onSelect={setSelectedId} onChange={patchLayer} onAdd={addLayer} onDuplicate={duplicateLayer} onDelete={deleteLayer} />
        </div>
        <div className={cn("sticker p-4", panel === "style" ? "block" : "hidden", "lg:block")}>
          <h2 className="mb-3 text-lg font-black">{t.studio.style}</h2>
          <TextPanel mode="style" layers={layers} selected={selected} onSelect={setSelectedId} onChange={patchLayer} onAdd={addLayer} onDuplicate={duplicateLayer} onDelete={deleteLayer} />
        </div>
      </section>

      <ConfirmDialog open={confirmReset} title={t.studio.reset} message={t.studio.resetConfirm} confirmLabel={t.studio.reset} onConfirm={doReset} onCancel={() => setConfirmReset(false)} />
      <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} categories={categories} userId={userId} configured={configured} makeBlobs={makePublishBlobs} />
    </div>
  );
}
