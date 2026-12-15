import { NextResponse } from "next/server";
import { exportProjectToMarkdown } from "@/lib/export-md";
import { getProject } from "@/lib/store";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }

  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "md";

  if (format === "json") {
    return new NextResponse(JSON.stringify(project, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${project.id}.json"`,
      },
    });
  }

  const md = exportProjectToMarkdown(project);
  return new NextResponse(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${project.id}-laporan-uim.md"`,
    },
  });
}
