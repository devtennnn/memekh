import { Logo } from "./logo";

/** Shown while the real header (session lookup) streams in, so the page paints immediately. */
export function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        <div className="ml-auto flex items-center gap-2" aria-hidden>
          <div className="skeleton h-10 w-24" />
          <div className="skeleton size-10" />
        </div>
      </div>
    </header>
  );
}
