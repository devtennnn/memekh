import { cn } from "@/lib/utils";

/** Avatar with a deterministic coloured fallback (initial letter). Uses a plain <img>: avatars are tiny. */
export function Avatar({
  profile,
  size = 40,
  className,
}: {
  profile: { username: string; display_name?: string | null; avatar_url?: string | null };
  size?: number;
  className?: string;
}) {
  const name = profile.display_name || profile.username || "?";
  const palette = ["bg-lime", "bg-purple text-white", "bg-coral", "bg-cream"];
  const color = palette[[...profile.username].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
  if (profile.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={profile.avatar_url} alt="" width={size} height={size} loading="lazy" className={cn("rounded-full border-2 border-ink object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className={cn("inline-flex items-center justify-center rounded-full border-2 border-ink font-black text-charcoal", color, className)}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {[...name][0]?.toUpperCase()}
    </span>
  );
}
