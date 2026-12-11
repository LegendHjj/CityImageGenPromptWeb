import JSZip from "jszip";
import {
  assetURL,
  promptSchema,
  publishingEntry,
  draftEntrySchema,
  type PromptEntry,
} from "./core";
import {
  personalSchema,
  type Draft,
  type Personal,
  collectionSchema,
} from "./storage";
import { z } from "zod";
export function download(
  data: Blob | string,
  name: string,
  type = "application/json",
) {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const json = (value: unknown) => JSON.stringify(value, null, 2);
export function codexInstruction(entry: PromptEntry, replaceExisting = false) {
  const action = replaceExisting
    ? `Replace the existing object with ID ${entry.id} and slug ${entry.slug} in src/data/prompts.json with this updated object:`
    : "Append this object to src/data/prompts.json:";
  const caution = replaceExisting
    ? "Keep this prompt's ID and slug. Do not change unrelated prompts."
    : "Do not overwrite existing IDs or slugs without confirmation. Do not change unrelated prompts.";
  return `${replaceExisting ? "Update" : "Add"} this prompt in my AI Prompt Library.\n\nSlug: ${entry.slug}\n\nCopy the supplied before/after images into public/images/prompts/${entry.slug}/ using the filenames in the object below.\n\n${action}\n\n${json(publishingEntry(entry))}\n\nValidate against PromptEntry. ${caution} Run npm test, npm run build and npm run test:e2e afterward. Redeploy the static site to publish.`;
}
function extension(blob: Blob) {
  const ext: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  if (!ext[blob.type]) throw new Error("Use JPEG, PNG or WebP images.");
  return ext[blob.type];
}
async function getImage(blob: Blob | undefined, path: string) {
  if (blob) return blob;
  if (!path)
    throw new Error(
      "Both before and after images are required for a publishing bundle.",
    );
  const r = await fetch(assetURL(path));
  if (!r.ok)
    throw new Error(
      "An image could not be loaded. Upload it directly before exporting.",
    );
  return r.blob();
}
export async function codexBundle(draft: Draft, replaceExisting = false) {
  const before = await getImage(draft.before, draft.entry.beforeImage);
  const after = await getImage(draft.after, draft.entry.afterImage);
  const beforeName = `before.${extension(before)}`,
    afterName = `after.${extension(after)}`;
  const extras = await Promise.all(
    (draft.entry.imagePairs ?? []).map(async (pair, index) => {
      const before = await getImage(
        draft.extraImages?.[index]?.before,
        pair.beforeImage,
      );
      const after = await getImage(
        draft.extraImages?.[index]?.after,
        pair.afterImage,
      );
      return {
        before,
        after,
        beforeName: `before-${index + 2}.${extension(before)}`,
        afterName: `after-${index + 2}.${extension(after)}`,
      };
    }),
  );
  const entry = promptSchema.parse({
    ...publishingEntry(draft.entry),
    beforeImage: `/images/prompts/${draft.entry.slug}/${beforeName}`,
    afterImage: `/images/prompts/${draft.entry.slug}/${afterName}`,
    imagePairs: draft.entry.imagePairs?.map((_, index) => ({
      beforeImage: `/images/prompts/${draft.entry.slug}/${extras[index].beforeName}`,
      afterImage: `/images/prompts/${draft.entry.slug}/${extras[index].afterName}`,
    })),
  });
  const zip = new JSZip();
  zip.file("prompt-entry.json", json(entry));
  zip.file(beforeName, before);
  zip.file(afterName, after);
  extras.forEach((pair) => {
    zip.file(pair.beforeName, pair.before);
    zip.file(pair.afterName, pair.after);
  });
  zip.file("README.md", codexInstruction(entry, replaceExisting));
  return zip.generateAsync({ type: "blob" });
}
export async function blobData(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(blob);
  });
}
const draftBackupSchema = z.object({
  id: z.string(),
  entry: draftEntrySchema,
  before: z
    .string()
    .regex(/^data:image\/(png|jpeg|webp);base64,/)
    .optional(),
  after: z
    .string()
    .regex(/^data:image\/(png|jpeg|webp);base64,/)
    .optional(),
  extraImages: z
    .array(
      z.object({
        before: z.string().regex(/^data:image\/(png|jpeg|webp);base64,/).optional(),
        after: z.string().regex(/^data:image\/(png|jpeg|webp);base64,/).optional(),
      }),
    )
    .optional(),
  savedAt: z.string().datetime(),
});
export const backupSchema = z
  .object({
    kind: z.literal("prompt-atlas-backup"),
    version: z.literal(1),
    personal: personalSchema.optional(),
    drafts: z.array(draftBackupSchema).optional(),
    collections: z.array(collectionSchema).optional(),
  })
  .superRefine((backup, ctx) => {
    const ids = new Set<string>(),
      slugs = new Set<string>();
    backup.drafts?.forEach((draft, index) => {
      if (
        ids.has(draft.id) ||
        ids.has(draft.entry.id) ||
        (draft.entry.slug && slugs.has(draft.entry.slug))
      )
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["drafts", index],
          message: "Duplicate draft ID or slug in backup",
        });
      ids.add(draft.id);
      ids.add(draft.entry.id);
      if (draft.entry.slug) slugs.add(draft.entry.slug);
    });
  });
export async function createBackup(
  drafts: Draft[],
  personal?: Personal,
  collections?: Personal["collections"],
) {
  return {
    kind: "prompt-atlas-backup" as const,
    version: 1 as const,
    personal,
    collections,
    drafts: await Promise.all(
      drafts.map(async (d) => ({
        ...d,
        before: d.before ? await blobData(d.before) : undefined,
        after: d.after ? await blobData(d.after) : undefined,
        extraImages: d.extraImages
          ? await Promise.all(
              d.extraImages.map(async (pair) => ({
                before: pair.before ? await blobData(pair.before) : undefined,
                after: pair.after ? await blobData(pair.after) : undefined,
              })),
            )
          : undefined,
      })),
    ),
  };
}
export async function restoreBackup(input: unknown) {
  const b = backupSchema.parse(input);
  const drafts: Draft[] = await Promise.all(
    (b.drafts ?? []).map(async (d) => ({
      ...d,
      before: d.before ? await (await fetch(d.before)).blob() : undefined,
      after: d.after ? await (await fetch(d.after)).blob() : undefined,
      extraImages: d.extraImages
        ? await Promise.all(
            d.extraImages.map(async (pair) => ({
              before: pair.before
                ? await (await fetch(pair.before)).blob()
                : undefined,
              after: pair.after
                ? await (await fetch(pair.after)).blob()
                : undefined,
            })),
          )
        : undefined,
    })),
  );
  return { ...b, drafts };
}
