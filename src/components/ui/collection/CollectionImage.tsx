"use client";

import { useState, type ReactNode } from "react";
import { ImageOff } from "lucide-react";
import { imageUrlSchema } from "@/lib/uploads/image-policy";
import type { ListColumn } from "@/lib/list/types";

const imageUrl = imageUrlSchema();
const sizeClasses = { sm: "size-8", md: "size-12", lg: "size-24", fill: "size-full" };

function Thumbnail({ src, label, fallback }: { src: string; label: string; fallback?: ReactNode }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  if (state === "failed") return <Placeholder label={label} fallback={fallback} />;
  // Load directly: arbitrary public providers must not turn the server into an image-fetching proxy.
  // eslint-disable-next-line @next/next/no-img-element
  return <>{state === "loading" && (fallback ?? <ImageOff className="size-4" aria-hidden="true" />)}<img src={src} alt={label} width={96} height={96} loading="lazy" decoding="async" referrerPolicy="no-referrer"
    className="absolute inset-0 size-full object-cover" onLoad={() => setState("ready")} onError={() => setState("failed")} /></>;
}

function Placeholder({ label, fallback }: { label: string; fallback?: ReactNode }) {
  return <span role="img" aria-label={`${label}: imagen no disponible`} className={fallback ? "size-full" : undefined}>{fallback ?? <ImageOff className="size-4" aria-hidden="true" />}</span>;
}

export default function CollectionImage({ value, label, size = "sm", shape = "rounded", fallback }: {
  value: unknown; label: string; shape?: ListColumn["imageShape"];
  /** `fill` (custom cards only): covers its container, without frame. */
  size?: ListColumn["imageSize"] | "fill";
  /** Shown instead of the generic icon while loading, without image or if it fails. */
  fallback?: ReactNode;
}) {
  const parsed = imageUrl.safeParse(value);
  return <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-base-200 text-base-content/40 align-middle ${sizeClasses[size]} ${size === "fill" ? "" : `border border-base-300 ${shape === "squared" ? "rounded-none" : "rounded-lg"}`}`} data-collection-image data-image-shape={shape}>
    {parsed.success ? <Thumbnail key={parsed.data} src={parsed.data} label={label} fallback={fallback} /> : <Placeholder label={label} fallback={fallback} />}
  </span>;
}
