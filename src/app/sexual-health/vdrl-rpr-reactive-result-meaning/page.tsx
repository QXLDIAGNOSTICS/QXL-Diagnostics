import SexualHealthArticle from "@/components/sexual-health/SexualHealthArticle";
import { articleMetadata } from "@/content/sexual-health/metadata";
import { vdrlRprReactiveResult } from "@/content/sexual-health/vdrl-rpr-reactive-result-meaning";

export const metadata = articleMetadata(vdrlRprReactiveResult);

export default function Page() {
  return <SexualHealthArticle content={vdrlRprReactiveResult} />;
}
