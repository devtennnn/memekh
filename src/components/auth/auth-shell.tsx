import { LogoMark } from "@/components/layout/logo";

export function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-md gap-6 py-4 sm:py-10">
      <div className="space-y-2 text-center">
        <LogoMark className="wiggle mx-auto size-16" />
        <h1 className="text-3xl font-black">{title}</h1>
        {sub && <p className="text-muted">{sub}</p>}
      </div>
      <div className="sticker p-5 sm:p-7">{children}</div>
    </div>
  );
}
