import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { BUILT_IN_COMMANDS, COMMAND_TEMPLATES } from "@/lib/commands";
import { addCustomSkill, listCustomSkills, removeCustomSkill } from "@/lib/skills-store";

const CreateSkillSchema = z.object({
  command: z
    .string()
    .min(2)
    .transform((v) => (v.startsWith("/") ? v.toLowerCase() : `/${v.toLowerCase()}`))
    .refine((v) => /^\/[a-z0-9_-]+$/.test(v), "Gunakan huruf kecil, nombor, - atau _ sahaja"),
  name: z.string().min(2),
  description: z.string().min(5),
  instructions: z.string().min(10),
});

export async function GET() {
  const customSkills = await listCustomSkills();
  return NextResponse.json({
    builtInCommands: BUILT_IN_COMMANDS,
    templates: COMMAND_TEMPLATES,
    customSkills,
  });
}

export async function POST(req: Request) {
  const parsed = CreateSkillSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Format skill tidak sah", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const customSkills = await addCustomSkill({
    id: `skill-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ customSkills }, { status: 201 });
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Parameter id diperlukan" }, { status: 400 });
  }
  const customSkills = await removeCustomSkill(id);
  return NextResponse.json({ customSkills });
}
