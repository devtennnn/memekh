import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Responsive, lazy image. Local SVG templates use a plain <img> (vector, no optimisation needed);
 * Supabase Storage images go through next/image for responsive AVIF/WebP.
 * Fills its parent: give the parent a size (e.g. aspect-square) and `relative`.
 */
export function SmartImage({
  src,
  alt,
  sizes = "(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw",
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const isLocalSvg = src.startsWith("/") && src.endsWith(".svg");
  const remoteOk = /^https:\/\/[^/]+\/storage\/v1\/object\/public\//.test(src);
  if (isLocalSvg || !remoteOk) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className={cn("absolute inset-0 size-full", className)} />;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
}

/** Natural-aspect image for detail pages (unknown height). */
export function IntrinsicImage({ src, alt, priority = false, className }: { src: string; alt: string; priority?: boolean; className?: string }) {
  const remoteOk = /^https:\/\/[^/]+\/storage\/v1\/object\/public\//.test(src);
  if (!remoteOk) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} decoding="async" className={cn("h-auto w-full", className)} />;
  }
  return <Image src={src} alt={alt} width={1600} height={1600} sizes="(min-width:1024px) 55vw, 100vw" priority={priority} style={{ width: "100%", height: "auto" }} className={className} />;
}
