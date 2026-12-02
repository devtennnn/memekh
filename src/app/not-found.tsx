import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-16 text-center">
      <div className="wiggle text-8xl" aria-hidden>🤷</div>
      <h1 className="text-4xl font-black">{t.notFoundPage.title}</h1>
      <p className="text-muted">{t.notFoundPage.body}</p>
      <Link href="/" className={buttonVariants({ variant: "accent", size: "lg" })}>{t.notFoundPage.cta}</Link>
    </div>
  );
}
