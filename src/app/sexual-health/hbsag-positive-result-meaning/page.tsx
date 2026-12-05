import SexualHealthArticle from "@/components/sexual-health/SexualHealthArticle";
import { articleMetadata } from "@/content/sexual-health/metadata";
import { hbsagPositiveResult } from "@/content/sexual-health/hbsag-positive-result-meaning";

export const metadata = articleMetadata(hbsagPositiveResult);

export default function Page() {
  return <SexualHealthArticle content={hbsagPositiveResult} />;
}
