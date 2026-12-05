import SexualHealthArticle from "@/components/sexual-health/SexualHealthArticle";
import { articleMetadata } from "@/content/sexual-health/metadata";
import { hivReactiveResult } from "@/content/sexual-health/hiv-reactive-result-meaning";

export const metadata = articleMetadata(hivReactiveResult);

export default function Page() {
  return <SexualHealthArticle content={hivReactiveResult} />;
}
