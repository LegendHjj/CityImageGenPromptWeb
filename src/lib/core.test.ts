import { describe, expect, it } from "vitest";
import {
  promptSchema,
  validateEntries,
  slugify,
  languageText,
  interpolate,
  selectPrompts,
  similarPrompts,
  resolveDuplicates,
  normalizeTags,
} from "./core";
import samples from "../data/prompts.json";
const entry = {
  id: "watercolor",
  slug: "watercolor",
  title: "Delicate watercolor",
  beforeImage: "/images/b.webp",
  afterImage: "/images/a.webp",
  prompt: { en: "  Apply watercolor.\n\nKeep the subject.  ", zh: "水彩风格" },
  category: "Architecture",
  styles: ["Watercolor"],
  tags: ["水彩"],
  languages: ["en", "zh"],
  createdAt: "2026-01-01",
};
describe("published data boundary", () => {
  it("preserves prompt references separately from legacy photo credits", () => {
    const reference = { platform: "Threads", url: "https://www.threads.com/@maker/post/ABC", author: "@maker" };
    const parsed = promptSchema.parse({ ...entry, reference, source: { platform: "Other", notes: "CC0 photo" } });
    expect(parsed.reference).toEqual(reference);
    expect(parsed.source?.notes).toBe("CC0 photo");
  });
  it("rejects missing and unsafe reference URLs", () => {
    for (const url of [undefined, "", "javascript:alert(1)", "https://"])
      expect(promptSchema.safeParse({ ...entry, reference: { platform: "Threads", url } }).success).toBe(false);
  });
  it("validates multilingual entries without modifying prompt whitespace", () => {
    expect(promptSchema.parse(entry).prompt.en).toBe(entry.prompt.en);
  });
  it("rejects missing languages, unsafe sources and invalid dates", () => {
    expect(promptSchema.safeParse({ ...entry, prompt: {} }).success).toBe(
      false,
    );
    expect(
      promptSchema.safeParse({
        ...entry,
        source: { platform: "Other", url: "javascript:alert(1)" },
      }).success,
    ).toBe(false);
    expect(
      promptSchema.safeParse({ ...entry, createdAt: "yesterday" }).success,
    ).toBe(false);
  });
  it("keeps valid records and reports invalid and duplicate records", () => {
    const result = validateEntries([entry, {}, entry]);
    expect(result.entries).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
  });
  it("accepts complete extra examples and rejects half-filled pairs", () => {
    const pair = {
      beforeImage: "/images/before-2.webp",
      afterImage: "/images/after-2.webp",
    };
    expect(promptSchema.safeParse({ ...entry, imagePairs: [pair] }).success).toBe(true);
    expect(
      promptSchema.safeParse({
        ...entry,
        imagePairs: [{ ...pair, afterImage: "" }],
      }).success,
    ).toBe(false);
  });
});
it("keeps sample prompts independent of location and building names", () => {
  for (const sample of samples) {
    const parsed = promptSchema.parse(sample);
    expect(Object.keys(parsed)).not.toContain("location");
    expect(Object.keys(parsed)).not.toContain("subject");
    expect(JSON.stringify([parsed.prompt, parsed.templatePrompt])).not.toMatch(
      /\{\{(?:city|country|landmark)\}\}|Mount Fuji|Tokyo|KLCC|Hong Kong|Colmar|Langkawi|Penang|Singapore|Amsterdam|Kyoto/i,
    );
  }
});
it("creates safe multilingual slugs and normalizes tags", () => {
  expect(slugify(" Soft Watercolor & Ink! ")).toBe("soft-watercolor-ink");
  expect(slugify("建筑 水彩")).toBe("建筑-水彩");
  expect(normalizeTags("Watercolour, watercolor, SKETCH")).toEqual([
    "Watercolor",
    "Sketch",
  ]);
});
it("falls back to available language and preserves exact stored text", () => {
  expect(languageText({ en: " A " }, "zh")).toEqual({
    text: " A ",
    language: "en",
  });
  expect(languageText({ zh: "水彩" }, "en").text).toBe("水彩");
});
it("interpolates repeated variables literally and keeps missing variables visible", () => {
  expect(
    interpolate("{{subject}} / {{subject}} at {{aspectRatio}}", { subject: "$&" }),
  ).toBe("$& / $& at {{aspectRatio}}");
});
it("ignores inherited object properties in template variables", () => {
  expect(interpolate("{{constructor}} / {{toString}}", {})).toBe(
    "{{constructor}} / {{toString}}",
  );
});
it("searches Chinese and combines style filters", () => {
  const p = promptSchema.parse(entry);
  expect(selectPrompts([p], { search: "水彩", style: "Watercolor" })).toHaveLength(
    1,
  );
  expect(
    selectPrompts([p], { search: "watercolor", style: "Miniature" }),
  ).toHaveLength(0);
});
it("ignores legacy photo source query parameters", () => {
  const p = promptSchema.parse({ ...entry, source: { platform: "Other" } });
  const legacyFilters = { search: "watercolor", source: "Threads" };
  expect(selectPrompts([p], legacyFilters)).toHaveLength(1);
});
it("ranks similar prompts and excludes the current entry", () => {
  const p = promptSchema.parse(entry);
  const q = { ...p, id: "other", slug: "other" };
  expect(similarPrompts(p, [p, q])[0].id).toBe("other");
});
it("handles both id and slug collisions explicitly", () => {
  const p = promptSchema.parse(entry);
  expect(resolveDuplicates([p], [p], "skip")).toEqual([]);
  expect(resolveDuplicates([p], [p], "replace")[0].id).toBe("watercolor");
  const copies = resolveDuplicates([p, p], [p], "copy");
  expect(new Set(copies.map((x) => x.slug)).size).toBe(2);
  expect(copies[0].id).not.toBe("watercolor");
});
