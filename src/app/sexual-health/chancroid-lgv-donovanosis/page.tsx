import SexualHealthArticle from "@/components/sexual-health/SexualHealthArticle";
import { articleMetadata } from "@/content/sexual-health/metadata";
import { chancroidLgvDonovanosis } from "@/content/sexual-health/chancroid-lgv-donovanosis";

export const metadata = articleMetadata(chancroidLgvDonovanosis);

export default function Page() {
  return <SexualHealthArticle content={chancroidLgvDonovanosis} />;
}
