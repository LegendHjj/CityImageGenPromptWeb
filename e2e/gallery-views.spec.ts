import { test, expect } from "@playwright/test";

test("gallery always shows pairs and preserves the selected example", async ({
  page,
}) => {
  await page.goto("/?view=after");
  const card = page.getByTestId("prompt-card").first();
  const images = card.locator("img");
  await expect(images).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: /^(Before|Pairs|After)$/ }),
  ).toHaveCount(0);
  await expect(card.locator(".image-label")).toHaveText(["Before", "After"]);
  const firstPair = await images.evaluateAll((imgs) =>
    imgs.map((img) => img.getAttribute("src")),
  );
  await card.getByRole("button", { name: /Next example for/ }).click();
  const original = await images.first().getAttribute("src");
  const result = await images.last().getAttribute("src");
  for (const image of [images.first(), images.last()]) {
    await expect
      .poll(() => image.evaluate((i: HTMLImageElement) => i.currentSrc))
      .toMatch(/\.preview\.webp$/);
  }
  await card.getByRole("link", { name: /^View / }).click();
  const viewer = page.locator(".viewer");
  await expect(viewer.locator("img").first()).toHaveAttribute("src", original!);
  await expect(viewer.locator("img").last()).toHaveAttribute("src", result!);
  await expect(viewer.locator("img").last()).not.toHaveAttribute("srcset");
  await viewer.getByRole("button", { name: "Previous example" }).click();
  await page.getByRole("link", { name: "Back to gallery" }).click();
  await expect(images).toHaveCount(2);
  await expect(images.first()).toHaveAttribute("src", firstPair[0]!);
  await expect(images.last()).toHaveAttribute("src", firstPair[1]!);
});

test("mobile status choices and filters fit and stay usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(
    page.getByTestId("prompt-card").first().locator("img"),
  ).toHaveCount(2);
  const tabs = page.getByRole("navigation", { name: "Prompt status" });
  await expect(tabs.getByRole("button")).toHaveCount(5);
  for (const tab of await tabs.getByRole("button").all()) {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    expect(
      await tabs.evaluate((nav) => nav.scrollWidth <= nav.clientWidth),
    ).toBe(true);
  }
  const all = tabs.getByRole("button", { name: "All prompts" });
  await all.click();
  await page
    .getByRole("combobox", { name: "Styles" })
    .selectOption("Japanese watercolor");
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".results-label")).toContainText("1 prompt");
  await page.getByRole("button", { name: "Remove style filter" }).click();
  await expect(page.getByTestId("prompt-card").nth(1)).toBeVisible();
});
