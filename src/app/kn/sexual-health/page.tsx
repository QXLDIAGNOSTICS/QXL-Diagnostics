import KnPage from "@/components/kn/KnPage";
import { knMetadata } from "@/content/kn/common";
import { HivTestingSafeguards } from "@/components/qxl/HivTestingSafeguards";
import { sexualHealthPage } from "@/content/kn/sexual-health";

export const metadata = knMetadata(sexualHealthPage);

export default function Page() {
  return (
    <KnPage page={sexualHealthPage}>
      <div className="mx-auto max-w-[1260px] space-y-6 px-4 py-8">
        <HivTestingSafeguards variant="hiv" locale="kn" />
        <HivTestingSafeguards variant="sti" locale="kn" />
      </div>
    </KnPage>
  );
}
