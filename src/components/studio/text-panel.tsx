"use client";
import { AlignCenter, AlignLeft, AlignRight, Bold, Copy, Italic, Plus, Trash2, CaseUpper } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Label, Select, Textarea } from "@/components/ui/input";
import { FONTS } from "@/lib/editor/fonts";
import type { Align, FontKey, TextLayer } from "@/lib/editor/types";
import { fmt } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

interface Props {
  layers: TextLayer[];
  selected: TextLayer | null;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<TextLayer>, key?: string) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  mode: "text" | "style";
}

function Range({ id, label, value, min, max, step, onChange, display }: { id: string; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string }) {
  return (
    <div>
      <div className="flex justify-between"><Label htmlFor={id}>{label}</Label><span className="text-xs font-bold text-muted tabular-nums">{display}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-[var(--primary)]" />
    </div>
  );
}

export function TextPanel({ layers, selected, onSelect, onChange, onAdd, onDuplicate, onDelete, mode }: Props) {
  const { t } = useI18n();
  const toggle = (active: boolean) => cn("h-10 w-10 !rounded-xl !p-0", active && "!bg-lime");

  return (
    <div className="space-y-4">
      {mode === "text" && (
        <>
          <div className="flex flex-wrap gap-2">
            {layers.map((l, i) => (
              <button key={l.id} onClick={() => onSelect(l.id)} aria-pressed={selected?.id === l.id}
                className={cn("max-w-[11rem] truncate rounded-full border-2 border-ink px-3 py-1.5 text-sm font-bold", selected?.id === l.id ? "bg-primary text-primary-fg" : "bg-card hover:bg-soft")}>
                {l.text.trim().slice(0, 14) || fmt(t.studio.layer, { n: i + 1 })}
              </button>
            ))}
            <Button size="sm" variant="accent" onClick={onAdd}><Plus className="size-4" />{t.studio.addText}</Button>
          </div>
          {selected ? (
            <>
              <div>
                <Label htmlFor="layer-text">{t.studio.text}</Label>
                <Textarea id="layer-text" value={selected.text} rows={3} maxLength={300} placeholder={t.studio.textPlaceholder}
                  onChange={(e) => onChange(selected.id, { text: e.target.value }, `text:${selected.id}`)} className="text-base" />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onDuplicate}><Copy className="size-4" />{t.studio.duplicate}</Button>
                <Button variant="danger" size="sm" onClick={onDelete}><Trash2 className="size-4" />{t.studio.deleteLayer}</Button>
              </div>
            </>
          ) : (
            <p className="rounded-xl bg-soft p-3 text-sm text-muted">{t.studio.noLayerSelected}</p>
          )}
        </>
      )}

      {mode === "style" && (selected ? (
        <div className="space-y-4">
          <div>
            <Label htmlFor="font">{t.studio.font}</Label>
            <Select id="font" value={selected.font} onChange={(e) => onChange(selected.id, { font: e.target.value as FontKey })}>
              {(Object.keys(FONTS) as FontKey[]).map((k) => <option key={k} value={k}>{t.studio.fonts[k]}</option>)}
            </Select>
          </div>
          <Range id="size" label={t.studio.size} value={selected.fontSize} min={0.025} max={0.22} step={0.001} display={`${Math.round(selected.fontSize * 1000) / 10}%`} onChange={(v) => onChange(selected.id, { fontSize: v }, `size:${selected.id}`)} />
          <Range id="boxw" label="↔" value={selected.width} min={0.15} max={1} step={0.01} display={`${Math.round(selected.width * 100)}%`} onChange={(v) => onChange(selected.id, { width: v }, `w:${selected.id}`)} />
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="color">{t.studio.color}</Label><input id="color" type="color" value={selected.color} onChange={(e) => onChange(selected.id, { color: e.target.value }, `c:${selected.id}`)} className="h-11 w-full cursor-pointer rounded-xl border-2 border-ink bg-card p-1" /></div>
            <div><Label htmlFor="scolor">{t.studio.outlineColor}</Label><input id="scolor" type="color" value={selected.strokeColor} onChange={(e) => onChange(selected.id, { strokeColor: e.target.value }, `sc:${selected.id}`)} className="h-11 w-full cursor-pointer rounded-xl border-2 border-ink bg-card p-1" /></div>
          </div>
          <Range id="stroke" label={t.studio.outlineWidth} value={selected.strokeWidth} min={0} max={0.3} step={0.005} display={`${Math.round(selected.strokeWidth * 100)}`} onChange={(v) => onChange(selected.id, { strokeWidth: v }, `sw:${selected.id}`)} />
          <div className="grid grid-cols-2 gap-3">
            <Range id="posx" label="X" value={selected.x} min={0} max={1} step={0.005} display={`${Math.round(selected.x * 100)}%`} onChange={(v) => onChange(selected.id, { x: v }, `x:${selected.id}`)} />
            <Range id="posy" label="Y" value={selected.y} min={0} max={1} step={0.005} display={`${Math.round(selected.y * 100)}%`} onChange={(v) => onChange(selected.id, { y: v }, `y:${selected.id}`)} />
          </div>
          <div>
            <Label>{t.studio.align}</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.studio.align}>
              {([["left", AlignLeft, t.studio.alignLeft], ["center", AlignCenter, t.studio.alignCenter], ["right", AlignRight, t.studio.alignRight]] as [Align, typeof AlignLeft, string][]).map(([a, Icon, label]) => (
                <Button key={a} variant="outline" size="icon" aria-label={label} title={label} aria-pressed={selected.align === a} className={toggle(selected.align === a)} onClick={() => onChange(selected.id, { align: a })}><Icon className="size-5" /></Button>
              ))}
              <span className="mx-1 w-px bg-ink/20" />
              <Button variant="outline" size="icon" aria-label={t.studio.bold} title={t.studio.bold} aria-pressed={selected.bold} className={toggle(selected.bold)} onClick={() => onChange(selected.id, { bold: !selected.bold })}><Bold className="size-5" /></Button>
              <Button variant="outline" size="icon" aria-label={t.studio.italic} title={t.studio.italic} aria-pressed={selected.italic} className={toggle(selected.italic)} onClick={() => onChange(selected.id, { italic: !selected.italic })}><Italic className="size-5" /></Button>
              <Button variant="outline" size="icon" aria-label={t.studio.uppercase} title={t.studio.uppercase} aria-pressed={selected.uppercase} className={toggle(selected.uppercase)} onClick={() => onChange(selected.id, { uppercase: !selected.uppercase })}><CaseUpper className="size-5" /></Button>
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-soft p-3 text-sm text-muted">{t.studio.noLayerSelected}</p>
      ))}
    </div>
  );
}
