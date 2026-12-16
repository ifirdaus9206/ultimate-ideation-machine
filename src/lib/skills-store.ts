import { promises as fs } from "fs";
import os from "os";
import path from "path";

export interface CustomSkill {
  id: string;
  command: string; // e.g. "/sop-builder"
  name: string;
  description: string;
  instructions: string;
  createdAt: string;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), ".uim-data")
  : path.join(process.cwd(), ".uim-data");
const SKILLS_PATH = path.join(DATA_DIR, "custom-skills.json");

async function readSkills(): Promise<CustomSkill[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(SKILLS_PATH, "utf-8");
    return JSON.parse(raw) as CustomSkill[];
  } catch {
    return [];
  }
}

async function writeSkills(skills: CustomSkill[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SKILLS_PATH, JSON.stringify(skills, null, 2), "utf-8");
}

export async function listCustomSkills(): Promise<CustomSkill[]> {
  return readSkills();
}

export async function addCustomSkill(skill: CustomSkill): Promise<CustomSkill[]> {
  const list = await readSkills();
  const next = [skill, ...list.filter((s) => s.command !== skill.command)];
  await writeSkills(next);
  return next;
}

export async function removeCustomSkill(id: string): Promise<CustomSkill[]> {
  const list = await readSkills();
  const next = list.filter((s) => s.id !== id);
  await writeSkills(next);
  return next;
}
