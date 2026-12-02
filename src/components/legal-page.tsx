import { fmt } from "@/lib/i18n/config";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/lib/site";
import { getI18n } from "@/lib/i18n/server";

export async function LegalPage({ title, sections, list }: { title: string; sections?: string[][]; list?: string[] }) {
  const { t } = await getI18n();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
        <p className="text-sm text-muted">{fmt(t.legal.updated, { date: "2026-12-02" })}</p>
      </header>
      {!CONTACT_EMAIL && <p role="note" className="rounded-2xl border-2 border-dashed border-ink bg-coral/25 p-4 text-sm font-semibold">{t.legal.templateNote}</p>}
      {sections?.map(([h, body], i) => (
        <section key={h} className="space-y-1.5">
          <h2 className="text-xl font-extrabold">{i + 1}. {h}</h2>
          <p className="text-muted">{body}</p>
        </section>
      ))}
      {sections && CONTACT_EMAIL && (
        <section className="space-y-1.5">
          <h2 className="text-xl font-extrabold">{sections.length + 1}. {t.legal.contactTitle}</h2>
          <p className="text-muted">{fmt(t.legal.contactBody, { operator: OPERATOR_NAME, email: CONTACT_EMAIL })}</p>
        </section>
      )}
      {list && (
        <ul className="space-y-3">
          {list.map((item) => <li key={item} className="sticker flex gap-3 p-4 !shadow-none"><span aria-hidden>✅</span><span>{item}</span></li>)}
        </ul>
      )}
    </article>
  );
}
