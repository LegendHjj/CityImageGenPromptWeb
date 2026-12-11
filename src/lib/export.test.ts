import { expect, it } from "vitest";
import { backupSchema, codexInstruction, json, createBackup, restoreBackup } from "./export";
import { promptSchema } from "./core";
import data from "../data/prompts.json";
import { initialPersonal } from "./storage";
it("exports a round-trippable entry and complete publishing instruction", () => {
  const entry = promptSchema.parse(data[0]);
  expect(promptSchema.parse(JSON.parse(json(entry)))).toEqual(entry);
  const instruction = codexInstruction(entry);
  expect(instruction).toContain("src/data/prompts.json");
  expect(instruction).toContain(`public/images/prompts/${entry.slug}/`);
  expect(instruction).toContain(
    "Do not overwrite existing IDs or slugs without confirmation",
  );
});
it("publishing exports retain the canonical prompt and credit without duplicate prompt fields", () => {
  const entry = promptSchema.parse({
    ...data[0],
    prompt: { en: " Exact canonical text.\n\nKeep formatting. " },
    languages: ["en"],
    reusablePrompt: { en: "Old duplicate" },
    templatePrompt: { en: "Old template" },
    variables: [{ key: "old", label: { en: "Old" } }],
    source: { platform: "Other", notes: "Legacy photo metadata" },
    reference: { platform: "Threads", url: "https://www.threads.com/@maker/post/ABC", author: "@maker" },
  });
  const instruction = codexInstruction(entry);
  expect(instruction).toContain(" Exact canonical text.");
  expect(instruction).toContain("https://www.threads.com/@maker/post/ABC");
  expect(instruction).not.toContain("reusablePrompt");
  expect(instruction).not.toContain("templatePrompt");
  expect(instruction).not.toContain('"variables"');
  expect(instruction).not.toContain('"source"');
});
it("legacy backups preserve canonical text, duplicate fields and incomplete reference edits", async () => {
  const entry = { ...promptSchema.parse(data[0]), reusablePrompt: { en: "Legacy style" }, reference: { platform: "Threads" as const, url: "unfinished", author: "@maker" } };
  const restored = await restoreBackup(await createBackup([{ id: "old-draft", entry, savedAt: new Date().toISOString() }]));
  expect(restored.drafts[0].entry.prompt).toEqual(entry.prompt);
  expect(restored.drafts[0].entry.reusablePrompt).toEqual({ en: "Legacy style" });
  expect(restored.drafts[0].entry.reference?.url).toBe("unfinished");
});
it("validates personal backup shape and rejects corrupted metadata", async () => {
  const backup = await createBackup([], initialPersonal);
  expect(backupSchema.safeParse(backup).success).toBe(true);
  expect(
    backupSchema.safeParse({ ...backup, personal: { items: [] } }).success,
  ).toBe(false);
});
it("round trips incomplete drafts so unfinished work can be recovered", async () => {
  const entry = {
    ...promptSchema.parse(data[0]),
    title: "",
    slug: "",
    prompt: { en: "" },
    languages: [] as ("en" | "zh")[],
    beforeImage: "",
    afterImage: "",
  };
  const backup = await createBackup([
    { id: "draft", entry, savedAt: new Date().toISOString() },
  ]);
  expect(
    backupSchema.parse(JSON.parse(json(backup))).drafts?.[0].entry.title,
  ).toBe("");
});
it("backs up and restores uploaded images for extra pairs", async () => {
  const blob = new Blob(["image bytes"], { type: "image/webp" });
  const backup = await createBackup([
    {
      id: "extra",
      entry: {
        ...promptSchema.parse(data[0]),
        imagePairs: [{ beforeImage: "", afterImage: "" }],
      },
      extraImages: [{ before: blob, after: blob }],
      savedAt: new Date().toISOString(),
    },
  ]);
  const restored = await restoreBackup(JSON.parse(json(backup)));
  expect(restored.drafts[0].extraImages?.[0].before?.size).toBe(blob.size);
  expect(restored.drafts[0].extraImages?.[0].after?.size).toBe(blob.size);
});
it("rejects duplicate drafts in a backup before writing to IndexedDB", async () => {
  const entry = promptSchema.parse(data[0]);
  const draft = { id: "same", entry, savedAt: new Date().toISOString() };
  const backup = await createBackup([draft, draft]);
  expect(backupSchema.safeParse(backup).success).toBe(false);
});
