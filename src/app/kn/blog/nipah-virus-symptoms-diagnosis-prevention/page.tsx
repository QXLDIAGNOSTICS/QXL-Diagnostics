import type { Metadata } from "next";
import NipahArticle from "@/components/nipah/NipahArticle";
import { NIPAH_KN } from "@/content/nipah/kn";
import { nipahMetadata } from "@/content/nipah/metadata";

export const metadata: Metadata = nipahMetadata(NIPAH_KN);

export default function Page() {
  return <NipahArticle content={NIPAH_KN} />;
}
