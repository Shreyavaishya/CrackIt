
import InterviewSetup from "@/components/InterviewSetup";
import { getWorkspaceUser } from "@/lib/dashboard";

export default async function InterviewPage() {
  await getWorkspaceUser();

  return <InterviewSetup />;
}