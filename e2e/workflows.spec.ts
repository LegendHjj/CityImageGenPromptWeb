import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import prompts from "../src/data/prompts.json" with { type: "json" };
const image = "public/images/prompts/minimal-travel-illustration/before.webp";
async function openFirst(page: Page) {
  await page.goto("/");
  await page
    .getByRole("link", { name: "View Minimal Travel Illustration" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Minimal Travel Illustration",
      exact: true,
    }),
  ).toBeVisible();
}
async function createDraft(page: Page) {
  await page.goto("/tools/add");
  await page
    .getByLabel("Title *", { exact: true })
    .fill("Watercolor style study");
  await page
    .getByLabel("English prompt")
    .fill("  Transform the supplied image into a watercolor.\n\nKeep its identity.  ");
  await page.getByLabel("Before image", { exact: true }).setInputFiles(image);
  await page.getByLabel("After image", { exact: true }).setInputFiles(image);
  await expect(page.getByAltText("Before upload preview")).toBeVisible();
  await expect(page.getByAltText("After upload preview")).toBeVisible();
  await page.getByRole("button", { name: /Save draft/ }).click();
  await expect(page.locator(".toast")).toContainText("Draft saved");
}
test("1 search English / Chinese and combine filters", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Search prompts" })
    .fill("watercolor");
  await expect(page.getByTestId("prompt-card")).toContainText(["Japanese watercolor art print"]);
  await expect(page).toHaveURL(/search=watercolor/);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByRole("textbox", { name: "Search prompts" })).toHaveValue("");
  await page.getByRole("textbox", { name: "Search prompts" }).fill("水彩");
  await expect(page.getByRole("textbox", { name: "Search prompts" })).toHaveValue("水彩");
  await expect(page.getByTestId("prompt-card")).toContainText(["Japanese watercolor art print"]);
  await expect(page.getByRole("combobox", { name: "Locations" })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Styles" }).selectOption("Japanese watercolor");
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
  await expect(page).toHaveURL(/style=Japanese\+watercolor/);
  await page.getByRole("button", { name: "Remove style filter" }).click();
  await expect(page.getByRole("textbox", { name: "Search prompts" })).toHaveValue("水彩");
  await expect(page.getByRole("combobox", { name: "Styles" })).toHaveValue("");
  await page.getByRole("combobox", { name: "Styles" }).selectOption("Japanese watercolor");
  await page.getByRole("link", { name: "View Japanese watercolor art print" }).click();
  await page.getByRole("link", { name: "Back to gallery" }).click();
  await expect(page.getByRole("textbox", { name: "Search prompts" })).toHaveValue("水彩");
  await expect(page.getByRole("link", { name: "Japanese watercolor art print", exact: true })).toBeFocused();
});
test("2 detail bilingual copy, keyboard shortcut and slider", async ({
  page,
}) => {
  await openFirst(page);
  await page.getByRole("button", { name: "中文", exact: true }).click();
  const original = page.locator(".prompt-block").first();
  await original
    .getByRole("button", { name: "Copy prompt", exact: true })
    .click();
  await expect(original.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "为每一张上传的旅行照片",
  );
  await page.getByRole("button", { name: "Comparison slider" }).click();
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue("51");
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "/prompt/minimal-travel-illustration",
  );
});
test("3 favorites persist across reload", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("prompt-card").first();
  await card.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.reload();
  await expect(
    page
      .getByTestId("prompt-card")
      .first()
      .getByRole("button", { name: "Favorite", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Favorites/ }).click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
});
test("4 want to try filter and tried status", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("prompt-card").first().getByRole("button", { name: "Organize" }).click();
  await page
    .getByTestId("prompt-card")
    .first()
    .getByRole("button", { name: "Want to try", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Prompt status" })
    .getByRole("button", { name: "Want to try" })
    .click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
  const organize = page.getByTestId("prompt-card").first().getByRole("button", { name: "Organize" });
  if (await organize.getAttribute("aria-expanded") === "false") await organize.click();
  await page
    .getByTestId("prompt-card")
    .first()
    .getByRole("button", { name: "Tried", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Prompt status" })
    .getByRole("button", { name: "Tried", exact: true })
    .click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
});
test("5 create, rename, remove from and delete a collection", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("prompt-card").first().getByRole("button", { name: "Organize" }).click();
  await page
    .getByTestId("prompt-card")
    .first()
    .getByRole("button", { name: "Add to collection" })
    .click();
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Style inspiration");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Collections", exact: true }).click();
  await page
    .getByRole("link", { name: "Style inspiration", exact: true })
    .click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
  await page.getByRole("textbox", { name: "Search prompts" }).fill("no matching example");
  await expect(page).toHaveURL(/\/collections\/.+search=/);
  await expect(page.getByRole("heading", { name: "No matching prompts" })).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Organize" }).click();
  await page.getByRole("button", { name: "Add to collection" }).click();
  await page.getByLabel("Style inspiration").click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("prompt-card")).toHaveCount(0);
  await page.goto("/collections");
  await page.getByRole("button", { name: "Rename Style inspiration" }).click();
  await page.getByLabel("Collection name").fill("Style ideas");
  await page.getByRole("button", { name: "Save collection" }).click();
  await page.getByRole("button", { name: "Delete Style ideas" }).click();
  await page
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Start a collection" }),
  ).toBeVisible();
});
test("6 compare two prompts and remove selection", async ({ page }) => {
  await page.goto("/");
  await page
    .getByTestId("prompt-card")
    .nth(0)
    .getByRole("button", { name: "Select for comparison" })
    .click();
  await page
    .getByTestId("prompt-card")
    .nth(1)
    .getByRole("button", { name: "Select for comparison" })
    .click();
  await page.getByRole("link", { name: "Compare", exact: true }).click();
  await expect(page.locator(".compare-column")).toHaveCount(2);
  await expect(
    page
      .locator(".compare-column")
      .first()
      .getByRole("button", { name: "Copy prompt", exact: true }),
  ).toBeVisible();
  await page
    .locator(".compare-column")
    .first()
    .getByRole("button", { name: /Remove .* from comparison/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Choose at least two prompts" }),
  ).toBeVisible();
});
test("7 detail exposes one exact prompt with a bilingual toggle", async ({ page }) => {
  const entry = prompts.find((entry) => entry.id === "kyoto-teahouse")!;
  await page.goto(`/prompt/${entry.slug}`);
  await expect(page.locator(".prompt-block")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Original prompt" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Reusable style prompt" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Source", exact: true })).toHaveCount(0);
  await page.locator(".prompt-block").getByRole("button", { name: "Copy prompt", exact: true }).click();
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n")).toBe(entry.prompt.en);
  await page.getByRole("button", { name: "中文", exact: true }).click();
  await expect(page.locator(".prompt-text")).toHaveText(entry.prompt.zh!);
});

test("8 manager uploads, previews and survives refresh", async ({ page }) => {
  await createDraft(page);
  await page.reload();
  await expect(page.getByLabel("Title *", { exact: true })).toHaveValue(
    "Watercolor style study",
  );
  await expect(page.getByAltText("Before upload preview")).toBeVisible();
  await page.getByRole("button", { name: "Full detail preview" }).click();
  await expect(page.getByRole("dialog")).toContainText("Watercolor style study");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("9 publishing ZIP contains validated JSON, real images and instructions", async ({
  page,
}) => {
  await createDraft(page);
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export for Codex", exact: true })
    .click();
  const d = await pending;
  const path = await d.path();
  const zip = await JSZip.loadAsync(await readFile(path!));
  expect(Object.keys(zip.files).sort()).toEqual([
    "README.md",
    "after.webp",
    "before.webp",
    "prompt-entry.json",
  ]);
  const entry = JSON.parse(
    await zip.file("prompt-entry.json")!.async("string"),
  );
  expect(entry.beforeImage).toBe(
    "/images/prompts/watercolor-style-study/before.webp",
  );
  expect(entry.prompt.en).toBe(
    "  Transform the supplied image into a watercolor.\n\nKeep its identity.  ",
  );
  expect(
    (await zip.file("before.webp")!.async("uint8array")).length,
  ).toBeGreaterThan(1000);
  expect(await zip.file("README.md")!.async("string")).toContain(
    "Do not overwrite existing IDs or slugs without confirmation",
  );
  await page.getByRole("button", { name: "Copy Codex instruction" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "src/data/prompts.json",
  );
});
test("multiple examples stay paired through draft, preview and ZIP export", async ({
  page,
}) => {
  await createDraft(page);
  await page.getByRole("button", { name: "Add another example" }).click();
  await page
    .getByLabel("Before 2 image", { exact: true })
    .setInputFiles("public/images/prompts/tilt-shift-miniature/before.webp");
  await page.getByRole("button", { name: "Export for Codex" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Each example needs a before and after image",
  );
  await page
    .getByLabel("After 2 image", { exact: true })
    .setInputFiles("public/images/prompts/tilt-shift-miniature/after.webp");
  await expect(page.getByAltText("After 2 upload preview")).toBeVisible();
  await page.getByRole("button", { name: /Save draft/ }).click();
  await expect(page.locator(".toast")).toContainText("Draft saved");
  await page.reload();
  await expect(page.getByAltText("Before 2 upload preview")).toBeVisible();
  await page.getByRole("button", { name: "Add another example" }).click();
  await page
    .getByLabel("Before 3 image", { exact: true })
    .setInputFiles("public/images/prompts/tilt-shift-miniature/before.webp");
  await expect(page.getByAltText("Before 3 upload preview")).toBeVisible();
  await page.getByRole("button", { name: "Remove example 3" }).click();
  await expect(page.getByLabel("Before 3 image")).toHaveCount(0);
  await expect(page.getByAltText("Before 2 upload preview")).toBeVisible();
  await page
    .getByRole("button", { name: "Next example for Watercolor style study" })
    .click();
  await expect(page.locator(".manager-preview .card-example-nav")).toContainText("2 / 2");
  await page.getByRole("button", { name: "Full detail preview" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Example 1 of 2");
  await dialog.getByRole("button", { name: "Next example" }).click();
  await expect(dialog).toContainText("Example 2 of 2");
  await dialog.getByRole("button", { name: "Comparison slider" }).click();
  await expect(dialog.getByRole("img", { name: /after, example 2/ })).toBeVisible();
  await page.keyboard.press("Escape");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export for Codex" }).click();
  const zip = await JSZip.loadAsync(
    await readFile((await (await pending).path())!),
  );
  expect(Object.keys(zip.files).sort()).toEqual([
    "README.md",
    "after-2.webp",
    "after.webp",
    "before-2.webp",
    "before.webp",
    "prompt-entry.json",
  ]);
  const exported = JSON.parse(await zip.file("prompt-entry.json")!.async("string"));
  expect(exported.imagePairs).toEqual([
    {
      beforeImage: "/images/prompts/watercolor-style-study/before-2.webp",
      afterImage: "/images/prompts/watercolor-style-study/after-2.webp",
    },
  ]);
  expect((await zip.file("after-2.webp")!.async("uint8array")).length).toBeGreaterThan(1000);
});

test("extra images can update an existing published prompt", async ({ page }) => {
  const published = prompts.find((p) => p.slug === "minimal-travel-illustration")!;
  const nextExample = (published.imagePairs?.length ?? 0) + 2;
  await openFirst(page);
  await page.getByRole("link", { name: "Edit images" }).click();
  await expect(page.getByRole("heading", { name: "Edit prompt" })).toBeVisible();
  await page.getByRole("button", { name: "Add another example" }).click();
  await page
    .getByLabel(`Before ${nextExample} image`, { exact: true })
    .setInputFiles("public/images/prompts/tilt-shift-miniature/before.webp");
  await page
    .getByLabel(`After ${nextExample} image`, { exact: true })
    .setInputFiles("public/images/prompts/tilt-shift-miniature/after.webp");
  await page.getByRole("button", { name: /Save draft/ }).click();
  await expect(page.locator(".toast")).toContainText("Draft saved");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Edit prompt" })).toBeVisible();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export for Codex" }).click();
  const zip = await JSZip.loadAsync(await readFile((await (await pending).path())!));
  const exported = JSON.parse(await zip.file("prompt-entry.json")!.async("string"));
  expect(exported.id).toBe(published.id);
  expect(exported.slug).toBe(published.slug);
  expect(exported.imagePairs).toHaveLength(nextExample - 1);
  expect(await zip.file("README.md")!.async("string")).toContain(
    `Replace the existing object with ID ${published.id}`,
  );
});

test("10 invalid import, valid duplicate copy and backup restore", async ({
  page,
}) => {
  await page.goto("/tools/library");
  await page.getByRole("button", { name: "Import & export" }).click();
  await page.getByLabel("JSON content").fill("{ invalid json");
  await page.getByRole("button", { name: "Validate import" }).click();
  await expect(page.getByRole("alert")).toContainText("Invalid JSON");
  const data = JSON.parse(await readFile("src/data/prompts.json", "utf8"));
  await page.getByLabel("JSON content").fill(JSON.stringify(data[0]));
  await page.getByRole("button", { name: "Validate import" }).click();
  await expect(page.locator(".import-review")).toContainText(
    "1 duplicate warnings",
  );
  await page.getByLabel("Duplicate handling").selectOption("replace");
  await page.getByRole("button", { name: "Import 1 valid entries" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Published prompts cannot be replaced",
  );
  await page.getByLabel("Duplicate handling").selectOption("copy");
  await page.getByRole("button", { name: "Import 1 valid entries" }).click();
  await expect(page.getByRole("status")).toContainText("1 entries imported");
  await page.getByRole("button", { name: "Drafts", exact: true }).click();
  await expect(page.locator(".draft-table article")).toHaveCount(1);
  await page.getByRole("button", { name: "Import & export" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Backup local library" }).click();
  const d = await pending;
  const backup = await readFile((await d.path())!, "utf8");
  expect(JSON.parse(backup).drafts).toHaveLength(1);
  await page.getByLabel("JSON content").fill(backup);
  await page.getByRole("button", { name: "Validate import" }).click();
  await page.getByRole("button", { name: "Confirm restore backup" }).click();
  await expect(page.getByRole("status")).toContainText("Backup restored");
});
test("responsive routes have no page overflow or missing images", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [1920, 1440, 1280, 1024, 768, 430, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "/",
      "/prompt/minimal-travel-illustration",
      "/collections",
      "/tools/add",
      "/tools/library",
    ]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} at ${width}`,
      ).toBe(true);
    }
  }
  expect(errors).toEqual([]);
  await page.goto("/");
  for (const card of await page.getByTestId("prompt-card").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator("img")).toHaveCount(2);
    await expect.poll(() => card.locator("img").evaluateAll((images) =>
      images.every((i) => (i as HTMLImageElement).naturalWidth > 0),
    )).toBe(true);
  }
});
