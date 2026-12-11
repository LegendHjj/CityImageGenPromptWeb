import { z } from "zod";
export type Language = "en" | "zh";
const textPair = z.object({
  en: z.string().optional(),
  zh: z.string().optional(),
});
const safeURL = z.string().refine(
  (v) =>
    !v ||
    (/^https?:\/\//i.test(v) &&
      (() => {
        try {
          new URL(v);
          return true;
        } catch {
          return false;
        }
      })()),
  "Use a complete http:// or https:// URL",
);
const imagePath = z
  .string()
  .refine(
    (v) =>
      !v ||
      /^(\/images\/|https?:\/\/|blob:|data:image\/(png|jpeg|webp);base64,)/i.test(
        v,
      ),
    "Use an image path or http(s) image URL",
  );
export const variableSchema = z.object({
  key: z
    .string()
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_]*$/,
      "Use a letter followed by letters, numbers or underscores",
    ),
  label: z.object({ en: z.string().min(1), zh: z.string().optional() }),
  defaultValue: z.string().optional(),
  placeholder: z.string().optional(),
});
const platformSchema = z.enum([
  "Threads",
  "Instagram",
  "Facebook",
  "X",
  "Pinterest",
  "Own",
  "Other",
]);
export const referenceSchema = z.object({
  platform: platformSchema,
  url: safeURL.refine((url) => !!url, "Add a reference URL"),
  author: z.string().optional(),
  notes: z.string().optional(),
});
export const promptSchema = z
  .object({
    id: z.string().min(1),
    slug: z
      .string()
      .min(1)
      .regex(
        /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u,
        "Use letters, numbers and single hyphens",
      ),
    title: z.string().trim().min(1, "Title is required"),
    shortDescription: z.string().optional(),
    beforeImage: imagePath,
    afterImage: imagePath,
    imagePairs: z
      .array(z.object({ beforeImage: imagePath, afterImage: imagePath }))
      .optional(),
    prompt: textPair.refine(
      (v) => !!(v.en?.trim() || v.zh?.trim()),
      "Add an English or Chinese prompt",
    ),
    reusablePrompt: textPair.optional(),
    templatePrompt: textPair.optional(),
    variables: z.array(variableSchema).optional(),
    reference: referenceSchema.optional(),
    category: z.string().trim().min(1, "Category is required"),
    styles: z.array(z.string()),
    tags: z.array(z.string()),
    source: z
      .object({
        platform: platformSchema,
        url: safeURL.optional(),
        author: z.string().optional(),
        notes: z.string().optional(),
      })
      .optional(),
    languages: z.array(z.enum(["en", "zh"])).min(1),
    createdAt: z.string().date(),
    updatedAt: z.string().date().optional(),
    featured: z.boolean().optional(),
    notes: z.string().optional(),
    sample: z.boolean().optional(),
  })
  .superRefine((p, ctx) => {
    p.imagePairs?.forEach((pair, index) => {
      for (const side of ["beforeImage", "afterImage"] as const)
        if (!pair[side])
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["imagePairs", index, side],
            message: "Each example needs a before and after image",
          });
    });
    for (const l of p.languages)
      if (!p.prompt[l]?.trim())
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["languages"],
          message: `${l} is listed but its prompt is empty`,
        });
    for (const l of ["en", "zh"] as const)
      if (p.prompt[l]?.trim() && !p.languages.includes(l))
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["languages"],
          message: `Include ${l} in languages`,
        });
  });
export type PromptEntry = z.infer<typeof promptSchema>;
// Keep legacy fields readable in backups; new exports use the prompt and its reference.
export function publishingEntry(entry: PromptEntry): PromptEntry {
  const { reusablePrompt, templatePrompt, variables, source, ...canonical } = entry;
  return canonical;
}
export function imagePairs(entry: PromptEntry) {
  return [
    { beforeImage: entry.beforeImage, afterImage: entry.afterImage },
    ...(entry.imagePairs ?? []),
  ];
}
// Drafts may be incomplete, but their backup still has a checked structure.
export const draftEntrySchema = promptSchema.innerType().extend({
  title: z.string(),
  slug: z.string(),
  category: z.string(),
  prompt: textPair,
  languages: z.array(z.enum(["en", "zh"])),
  createdAt: z.string(),
  reference: referenceSchema.extend({ url: z.string() }).optional(),
  variables: z
    .array(
      variableSchema.extend({
        key: z.string(),
        label: z.object({ en: z.string(), zh: z.string().optional() }),
      }),
    )
    .optional(),
  source: promptSchema
    .innerType()
    .shape.source.unwrap()
    .extend({ url: z.string().optional() })
    .optional(),
});
export function slugify(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}
export function normalizeTags(s: string) {
  return [
    ...new Set(
      s
        .split(",")
        .map((v) =>
          v
            .trim()
            .toLowerCase()
            .replace(/^watercolour$/, "watercolor"),
        )
        .filter(Boolean),
    ),
  ].map((v) => v[0].toUpperCase() + v.slice(1));
}
export function languageText(
  p: Partial<Record<Language, string>> | undefined,
  l: Language,
) {
  const language = p?.[l]?.trim() ? l : l === "en" ? "zh" : "en";
  return { text: p?.[language] ?? "", language };
}
export function interpolate(template: string, values: Record<string, string>) {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
    Object.hasOwn(values, key) && values[key]?.trim() ? values[key] : match,
  );
}
export const imageInstructions = (text: string) =>
  `Use the attached image as the visual subject/reference.\n\nPreserve the recognizable identity, architecture, structure and composition of my supplied image.\n\nApply the following visual treatment:\n\n${text}\n\nKeep the subject from my supplied image; do not substitute a different building or scene.`;
export function validateEntries(input: unknown) {
  const entries: PromptEntry[] = [];
  const errors: string[] = [];
  const raw = Array.isArray(input) ? input : [input];
  raw.forEach((v, i) => {
    const r = promptSchema.safeParse(v);
    if (!r.success)
      errors.push(
        `Entry ${i + 1}: ${r.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ")}`,
      );
    else if (entries.some((p) => p.id === r.data.id || p.slug === r.data.slug))
      errors.push(`Entry ${i + 1}: duplicate ID or slug (${r.data.slug})`);
    else entries.push(r.data);
  });
  return { entries, errors };
}
export type Filters = {
  search?: string;
  style?: string;
  category?: string;
  language?: string;
  featured?: string;
  status?: string;
  sort?: string;
  rating?: string;
};
export type PersonalItem = {
  favorite?: boolean;
  want?: boolean;
  tried?: boolean;
  viewedAt?: number;
  rating?: "Good" | "Excellent" | "";
};
export function selectPrompts(
  entries: PromptEntry[],
  f: Filters,
  items: Record<string, PersonalItem> = {},
) {
  const q = f.search?.trim().toLocaleLowerCase().split(/\s+/) ?? [];
  return entries
    .filter((p) => {
      const hay = [
        p.title,
        p.shortDescription,
        p.category,
        ...p.styles,
        ...p.tags,
        p.reference?.platform,
        p.reference?.author,
        p.prompt.en,
        p.prompt.zh,
      ]
        .join(" ")
        .toLocaleLowerCase();
      const s = items[p.id] ?? {};
      return (
        q.every((term) => hay.includes(term)) &&
        (!f.style || p.styles.includes(f.style)) &&
        (!f.category || p.category === f.category) &&
        (!f.language || p.languages.includes(f.language as Language)) &&
        (!f.featured || p.featured) &&
        (!f.rating || s.rating === f.rating) &&
        (!f.status ||
          f.status === "all" ||
          (f.status === "recent"
            ? !!s.viewedAt
            : !!s[f.status as "favorite" | "want" | "tried"]))
      );
    })
    .sort((a, b) => {
      switch (f.sort) {
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);
        case "az":
          return a.title.localeCompare(b.title);
        case "recent":
          return (items[b.id]?.viewedAt ?? 0) - (items[a.id]?.viewedAt ?? 0);
        case "favorites":
          return (
            Number(!!items[b.id]?.favorite) - Number(!!items[a.id]?.favorite)
          );
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
}
export function similarPrompts(p: PromptEntry, entries: PromptEntry[]) {
  const score = (q: PromptEntry) =>
    p.styles.filter((s) => q.styles.includes(s)).length * 3 +
    p.tags.filter((t) => q.tags.includes(t)).length +
    (p.category === q.category ? 2 : 0);
  return entries
    .filter((q) => q.id !== p.id)
    .map((q) => ({ q, s: score(q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map((x) => x.q);
}
export type DuplicatePolicy = "skip" | "copy" | "replace";
export function resolveDuplicates(
  incoming: PromptEntry[],
  existing: PromptEntry[],
  policy: DuplicatePolicy,
) {
  const used = [...existing];
  const result: PromptEntry[] = [];
  for (const p of incoming) {
    const conflicts = used.filter((q) => q.id === p.id || q.slug === p.slug);
    if (conflicts.length && policy === "skip") continue;
    let next = p;
    if (conflicts.length && policy === "copy") {
      let i = 2;
      while (used.some((q) => q.slug === `${p.slug}-${i}`)) i++;
      next = { ...p, id: crypto.randomUUID(), slug: `${p.slug}-${i}` };
    }
    if (conflicts.length && policy === "replace") {
      for (const c of conflicts) {
        const index = used.indexOf(c);
        if (index >= 0) used.splice(index, 1);
      }
    }
    used.push(next);
    result.push(next);
  }
  return result;
}
export function assetURL(path: string) {
  return path.startsWith("/images/")
    ? `${import.meta.env.BASE_URL}${path.slice(1)}`
    : path;
}
