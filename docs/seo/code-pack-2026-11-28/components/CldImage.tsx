"use client";
/**
 * components/CldImage.tsx
 * next/image for Cloudinary sources WITHOUT double optimisation through /_next/image.
 * Cloudinary does format (f_auto), quality (q_auto) and width. Use instead of <Image> for
 * res.cloudinary.com URLs only; local images keep the default loader.
 *
 *   <CldImage src="https://res.cloudinary.com/<cloud>/image/upload/v1/qxl/hero.jpg" alt="..." width={1200} height={630} priority />
 */
import Image, { type ImageProps, type ImageLoaderProps } from "next/image";

export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const marker = "/image/upload/";
  if (!src.includes("res.cloudinary.com") || !src.includes(marker)) return src;
  const t = ["f_auto", "c_limit", `w_${width}`, `q_${quality ?? "auto"}`].join(",");
  return src.replace(marker, `${marker}${t}/`);
}

export function CldImage(props: ImageProps) {
  return <Image {...props} loader={cloudinaryLoader} />;
}
