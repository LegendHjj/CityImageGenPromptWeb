import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import prompts from "../src/data/prompts.json" with { type: "json" };
test("keyboard search, modal focus trap and return focus", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(
    page.getByRole("textbox", { name: "Search prompts" }),
  ).toBeFocused();
  const filters = page.getByRole("button", { name: "Filters", exact: true });
  await filters.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
  await page.goto("/prompt/minimal-travel-illustration");
  await page.locator("h1").click();
  await page.keyboard.press("c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "Create a “real-photo vintage Japanese travel-poster stamp window” artwork",
  );
});
test("drag and drop, unsupported file and missing image fallback", async ({
  page,
}) => {
  await page.goto("/tools/add");
  const bytes = Array.from(
    await readFile("public/images/prompts/minimal-travel-illustration/before.webp"),
  );
  const dt = await page.evaluateHandle((data) => {
    const dt = new DataTransfer();
    dt.items.add(
      new File([new Uint8Array(data)], "before.webp", { type: "image/webp" }),
    );
    return dt;
  }, bytes);
  await page
    .locator(".upload-field")
    .first()
    .dispatchEvent("drop", { dataTransfer: dt });
  await expect(page.getByAltText("Before upload preview")).toBeVisible();
  await dt.dispose();
  await page
    .getByLabel("After image", { exact: true })
    .setInputFiles({
      name: "bad.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not an image"),
    });
  await expect(page.getByRole("alert")).toContainText("Choose a JPEG");
  await page.route("**/images/prompts/**", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByTestId("prompt-card").first()).toContainText(
    "Incomplete · add a result",
  );
  await expect(
    page.getByTestId("prompt-card").first().locator("img"),
  ).toHaveCount(0);
});
test("draft image backup restores after local draft deletion", async ({
  page,
}) => {
  await page.goto("/tools/add");
  await page.getByLabel("Title *", { exact: true }).fill("Unfinished idea");
  await page
    .getByLabel("Before image", { exact: true })
    .setInputFiles("public/images/prompts/minimal-travel-illustration/before.webp");
  await expect(page.getByAltText("Before upload preview")).toBeVisible();
  await page.getByRole("button", { name: /Save draft/ }).click();
  await expect(page.locator(".toast")).toContainText("Draft saved");
  await page.goto("/tools/library");
  await page.getByRole("button", { name: "Import & export" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Backup local library" }).click();
  const d = await pending;
  const text = await readFile((await d.path())!, "utf8");
  expect(JSON.parse(text).drafts[0].before).toMatch(
    /^data:image\/webp;base64,/,
  );
  await page.getByRole("button", { name: "Drafts", exact: true }).click();
  await page.getByRole("button", { name: "Delete Unfinished idea" }).click();
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page.locator(".draft-table article")).toHaveCount(0);
  await page.getByRole("button", { name: "Import & export" }).click();
  await page.getByLabel("JSON content").fill(text);
  await page.getByRole("button", { name: "Validate import" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Confirm restore backup" }).click();
  await page.getByRole("button", { name: "Drafts", exact: true }).click();
  await page.getByRole("link", { name: "Edit / preview" }).click();
  await expect(page.getByLabel("Title *", { exact: true })).toHaveValue(
    "Unfinished idea",
  );
  await expect(page.getByAltText("Before upload preview")).toBeVisible();
});
test("density, featured filters, recent history and credited reference preview", async ({
  page,
}) => {
  await page.goto("/");
  const first = page
    .getByTestId("prompt-card")
    .first()
    .locator(".image-frame")
    .first();
  const tall = (await first.boundingBox())!.height;
  await page.getByRole("button", { name: "Compact view" }).click();
  expect((await first.boundingBox())!.height).toBeLessThan(tall);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Compact view" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("Featured only").click();
  await page.getByRole("button", { name: "Show 2 prompts" }).click();
  await expect(page.getByTestId("prompt-card")).toHaveCount(2);
  await page
    .getByRole("combobox", { name: "Sort prompts" })
    .selectOption("oldest");
  await expect(page.getByTestId("prompt-card").first()).toContainText(
    prompts.filter((p) => p.featured).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0].title,
  );
  await page.goto("/prompt/isometric-travel-journal");
  await page.getByRole("button", { name: "中文", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "中文", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/?status=recent");
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
  await page.goto("/tools/add?variant=minimal-travel-illustration");
  await page
    .getByLabel("Reference URL")
    .fill("https://www.threads.com/share/EXhHlL2ww/");
  await page.getByLabel("Reference account").fill("@maker");
  await page.getByRole("button", { name: "Full detail preview" }).click();
  await expect(page.getByText("Shared by @maker")).toBeVisible();
  const source = page.getByRole("link", { name: "View thread" });
  await expect(source).toHaveAttribute("rel", "noopener noreferrer");
  await expect(source).toHaveAttribute(
    "href",
    "https://www.threads.com/share/EXhHlL2ww/",
  );
});
test("four-prompt comparison scrolls on mobile without overflowing the page", async ({
  page,
}) => {
  await page.goto("/");
  for (let i = 0; i < 4; i++)
    await page
      .getByTestId("prompt-card")
      .nth(i)
      .getByRole("button", { name: "Select for comparison" })
      .click();
  await page
    .getByTestId("prompt-card")
    .nth(4)
    .getByRole("button", { name: "Select for comparison" })
    .click();
  await expect(page.locator(".toast")).toContainText("up to four");
  await page.getByRole("link", { name: "Compare", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".compare-column")).toHaveCount(4);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    await page
      .locator(".compare-scroll")
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(true);
});
