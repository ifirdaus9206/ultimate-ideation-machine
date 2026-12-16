import { NextResponse } from "next/server";
import { z } from "zod";
import { executeSlashCommand } from "@/lib/commands";
import { listCustomSkills } from "@/lib/skills-store";

const ExecuteCommandSchema = z.object({
  prompt: z.string().min(2, "Sila tulis arahan atau pilih slash command"),
  activeProjectTitle: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = ExecuteCommandSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Arahan tidak sah", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const customSkills = await listCustomSkills();
    const result = await executeSlashCommand(
      parsed.data.prompt,
      customSkills,
      parsed.data.activeProjectTitle
    );
    return NextResponse.json({ result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ralat menjalankan arahan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
