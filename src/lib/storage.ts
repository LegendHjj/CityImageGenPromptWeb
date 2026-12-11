import { z } from "zod";
import type { PersonalItem, Language, PromptEntry } from "./core";
const itemSchema = z.object({
  favorite: z.boolean().optional(),
  want: z.boolean().optional(),
  tried: z.boolean().optional(),
  viewedAt: z.number().finite().optional(),
  rating: z.enum(["", "Good", "Excellent"]).optional(),
});
export const collectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  promptIds: z.array(z.string()),
});
export const personalSchema = z.object({
  version: z.literal(1),
  items: z.record(itemSchema),
  collections: z
    .array(collectionSchema)
    .refine(
      (v) => new Set(v.map((c) => c.id)).size === v.length,
      "Duplicate collection IDs",
    ),
  language: z.enum(["en", "zh"]),
  density: z.enum(["comfortable", "compact"]),
  compare: z.array(z.string()).max(4),
});
export type Personal = z.infer<typeof personalSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export const initialPersonal: Personal = {
  version: 1,
  items: {},
  collections: [],
  language: "en",
  density: "comfortable",
  compare: [],
};
export const storageKey = "prompt-atlas:personal:v1";
export function readPersonal(): { data: Personal; error?: string } {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { data: initialPersonal };
    return { data: personalSchema.parse(JSON.parse(raw)) };
  } catch {
    return {
      data: initialPersonal,
      error:
        "Your saved preferences could not be read. Export or recover your previous browser backup before saving new changes.",
    };
  }
}
export function writePersonal(p: Personal) {
  const previous = localStorage.getItem(storageKey);
  if (previous) {
    try {
      personalSchema.parse(JSON.parse(previous));
    } catch {
      localStorage.setItem(`${storageKey}:recovery`, previous);
    }
  }
  localStorage.setItem(storageKey, JSON.stringify(personalSchema.parse(p)));
}
export function recordViewed(
  p: Personal,
  id: string,
  now = Date.now(),
): Personal {
  const items = { ...p.items, [id]: { ...p.items[id], viewedAt: now } };
  const recent = Object.keys(items)
    .filter((k) => items[k].viewedAt)
    .sort((a, b) => items[b].viewedAt! - items[a].viewedAt!);
  for (const key of recent.slice(50)) {
    const { viewedAt: _, ...rest } = items[key];
    items[key] = rest;
  }
  return { ...p, items };
}
export function toggleItem(
  p: Personal,
  id: string,
  key: "favorite" | "want" | "tried",
): Personal {
  return {
    ...p,
    items: { ...p.items, [id]: { ...p.items[id], [key]: !p.items[id]?.[key] } },
  };
}
export function toggleCollection(
  p: Personal,
  id: string,
  promptId: string,
): Personal {
  return {
    ...p,
    collections: p.collections.map((c) =>
      c.id === id
        ? {
            ...c,
            promptIds: c.promptIds.includes(promptId)
              ? c.promptIds.filter((x) => x !== promptId)
              : [...c.promptIds, promptId],
          }
        : c,
    ),
  };
}
export type Draft = {
  id: string;
  entry: PromptEntry;
  before?: Blob;
  after?: Blob;
  extraImages?: { before?: Blob; after?: Blob }[];
  savedAt: string;
};
let database: Promise<IDBDatabase> | undefined;
function db() {
  if (!database)
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("prompt-atlas", 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore("drafts", { keyPath: "id" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => {
        database = undefined;
        reject(
          new Error(
            "Draft storage is unavailable. Export your work before leaving this page.",
          ),
        );
      };
    });
  return database;
}
export async function listDrafts(): Promise<Draft[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const r = d.transaction("drafts").objectStore("drafts").getAll();
    r.onsuccess = () => resolve(r.result as Draft[]);
    r.onerror = () => reject(r.error);
  });
}
export async function saveDrafts(drafts: Draft[], removeIds: string[] = []) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction("drafts", "readwrite");
    const store = tx.objectStore("drafts");
    removeIds.forEach((id) => store.delete(id));
    drafts.forEach((draft) => store.put(draft));
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(
        new Error(
          "Draft could not be saved. Storage may be full; export your work now.",
        ),
      );
    tx.onabort = () =>
      reject(
        new Error(
          "Saving was interrupted. Your previous drafts are unchanged.",
        ),
      );
  });
}
export type { PersonalItem, Language };
