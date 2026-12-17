import { NextResponse } from "next/server";
import type { AntiSlopPresetId } from "@/lib/anti-slop-design";
import { getDiscovery } from "@/lib/discovery-store";
import { generateProjectPlanPdf } from "@/lib/pdf-export";
import {
  generateSingleMarkdownExport,
  generateStarterKitZip,
} from "@/lib/starter-kit";
import type { IdeaDiscovery } from "@/types/discovery";

async function buildExportResponse(
  discovery: IdeaDiscovery,
  format: string,
  designPresetId?: AntiSlopPresetId
) {
  const slug = discovery.blueprint?.projectSlug || "project-starter-kit";

  if (format === "pdf") {
    const pdfBytes = await generateProjectPlanPdf(discovery, designPresetId);
    return new NextResponse(new Uint8Array(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${slug}-pelan-projek.pdf"`,
      },
    });
  }

  if (format === "json") {
    return new NextResponse(JSON.stringify(discovery, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}-plan.json"`,
      },
    });
  }

  if (format === "md") {
    const md = generateSingleMarkdownExport(discovery, designPresetId);
    return new NextResponse(md, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}-PLAN.md"`,
      },
    });
  }

  const zipBuf = await generateStarterKitZip(discovery, designPresetId);
  return new NextResponse(new Uint8Array(zipBuf), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${slug}-starter-kit.zip"`,
    },
  });
}

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const discovery = await getDiscovery(id);
  if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });
  const format = new URL(req.url).searchParams.get("format") || "zip";
  return buildExportResponse(discovery, format);
}

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const discovery: IdeaDiscovery | undefined = body.discovery || (await getDiscovery(id));
  if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });
  const format = body.format || new URL(req.url).searchParams.get("format") || "zip";
  const designPresetId = body.designPresetId as AntiSlopPresetId | undefined;
  return buildExportResponse(discovery, format, designPresetId);
}
