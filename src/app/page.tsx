import ErrorBoundary from "@/components/ErrorBoundary";
import UimWorkspace from "@/components/UimWorkspace";
import { listProjects } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = await listProjects();
  const aiMode = process.env.GEMINI_API_KEY ? "GEMINI_API" : "SIMULATION_ENGINE";
  return (
    <ErrorBoundary>
      <UimWorkspace initialProjects={projects} aiMode={aiMode} />
    </ErrorBoundary>
  );
}
