import type { Metadata } from "next";
import NipahArticle from "@/components/nipah/NipahArticle";
import { NIPAH_EN } from "@/content/nipah/en";
import { nipahMetadata } from "@/content/nipah/metadata";

export const metadata: Metadata = nipahMetadata(NIPAH_EN);

export default function Page() {
  return <NipahArticle content={NIPAH_EN} />;
}
