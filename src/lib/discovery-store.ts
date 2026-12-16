import { promises as fs } from "fs";
import os from "os";
import path from "path";
import type { IdeaDiscovery } from "@/types/discovery";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), ".uim-data")
  : path.join(process.cwd(), ".uim-data");
const STORE_PATH = path.join(DATA_DIR, "discoveries.json");

async function readAll(): Promise<IdeaDiscovery[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw) as IdeaDiscovery[];
  } catch {
    return [];
  }
}

async function writeAll(items: IdeaDiscovery[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(items, null, 2), "utf-8");
}

export async function listDiscoveries(): Promise<IdeaDiscovery[]> {
  const items = await readAll();
  return items.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getDiscovery(id: string): Promise<IdeaDiscovery | undefined> {
  const items = await readAll();
  return items.find((d) => d.id === id);
}

export async function saveDiscovery(item: IdeaDiscovery): Promise<IdeaDiscovery> {
  const items = await readAll();
  const updated = { ...item, updatedAt: new Date().toISOString() };
  const idx = items.findIndex((d) => d.id === item.id);
  if (idx >= 0) items[idx] = updated;
  else items.unshift(updated);
  await writeAll(items);
  return updated;
}

export async function deleteDiscovery(id: string): Promise<boolean> {
  const items = await readAll();
  const next = items.filter((d) => d.id !== id);
  if (next.length === items.length) return false;
  await writeAll(next);
  return true;
}
