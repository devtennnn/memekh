import { ShieldAlert } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

export default async function Forbidden() {
  const { t } = await getI18n();
  return (
    <div className="sticker mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
      <ShieldAlert className="size-12 text-coral" />
      <h1 className="text-2xl font-black">403</h1>
      <p className="text-muted">{t.admin.forbidden}</p>
    </div>
  );
}
