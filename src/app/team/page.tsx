import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { serverApi } from "@/lib/serverApi";
import type { Doctor } from "@/lib/api";
import fallbackTeam from "@/data/teamFallback.json";
import TeamView from "./TeamView";

// Edits made in the admin panel show up within five minutes.
export const revalidate = 300;

export default async function TeamPage() {
  const live = await serverApi.doctors.list();
  // Only people with a team-page role are shown here; the bundled snapshot is
  // used when the API is unreachable.
  const team = live.filter((d) => d.title);
  const fallback = fallbackTeam as unknown as Doctor[];
  const doctors = team.length > 0 ? [...team] : [...fallback];
  // Dr. Suhas B N sits on the medical review panel; keep his card even if the
  // admin panel has not added him yet.
  const suhas = fallback.find((d) => d.profile_path === "/dr-suhas-b-n");
  if (suhas && !doctors.some((d) => d.profile_path === "/dr-suhas-b-n" || /suhas/i.test(d.name ?? ""))) {
    doctors.push(suhas);
  }
  return (
    <>
      <BreadcrumbLd path="/team" name="Our Doctors" />
      <TeamView doctors={doctors} />
    </>
  );
}
