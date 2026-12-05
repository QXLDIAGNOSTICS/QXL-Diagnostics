import SexualHealthArticle from "@/components/sexual-health/SexualHealthArticle";
import { articleMetadata } from "@/content/sexual-health/metadata";
import { medicalReviewPanel } from "@/content/sexual-health/medical-review-panel";

export const metadata = articleMetadata(medicalReviewPanel);

export default function Page() {
  return <SexualHealthArticle content={medicalReviewPanel} />;
}
