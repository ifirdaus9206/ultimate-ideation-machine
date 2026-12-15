import { promises as fs } from "fs";
import os from "os";
import path from "path";
import type { UimProject } from "@/types/uim";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), ".uim-data")
  : path.join(process.cwd(), ".uim-data");
const STORE_PATH = path.join(DATA_DIR, "projects.json");

interface StoreShape {
  projects: UimProject[];
}

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    const initial: StoreShape = { projects: [] };
    await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2), "utf-8");
  }
}

async function readStore(): Promise<StoreShape> {
  await ensureStore();
  const raw = await fs.readFile(STORE_PATH, "utf-8");
  try {
    return JSON.parse(raw) as StoreShape;
  } catch {
    return { projects: [] };
  }
}

async function writeStore(data: StoreShape): Promise<void> {
  await ensureStore();
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function listProjects(): Promise<UimProject[]> {
  const store = await readStore();
  return store.projects.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getProject(id: string): Promise<UimProject | undefined> {
  const store = await readStore();
  return store.projects.find((p) => p.id === id);
}

export async function saveProject(project: UimProject): Promise<UimProject> {
  const store = await readStore();
  const updated = { ...project, updatedAt: new Date().toISOString() };
  const idx = store.projects.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    store.projects[idx] = updated;
  } else {
    store.projects.unshift(updated);
  }
  await writeStore(store);
  return updated;
}

export async function deleteProject(id: string): Promise<boolean> {
  const store = await readStore();
  const before = store.projects.length;
  store.projects = store.projects.filter((p) => p.id !== id);
  if (store.projects.length === before) return false;
  await writeStore(store);
  return true;
}
