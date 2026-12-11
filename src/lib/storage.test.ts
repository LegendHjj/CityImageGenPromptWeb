import { beforeEach, expect, it } from "vitest";
import {
  initialPersonal,
  readPersonal,
  writePersonal,
  toggleItem,
  toggleCollection,
  storageKey,
  recordViewed,
} from "./storage";
beforeEach(() => localStorage.clear());
it("retains the latest 50 viewed prompts", () => {
  let p = initialPersonal;
  for (let i = 0; i < 52; i++) p = recordViewed(p, String(i), i + 1);
  expect(Object.values(p.items).filter((v) => v.viewedAt)).toHaveLength(50);
  expect(p.items["0"].viewedAt).toBeUndefined();
  expect(p.items["51"].viewedAt).toBe(52);
});
it("persists favorites and independent statuses", () => {
  let p = toggleItem(initialPersonal, "a", "favorite");
  p = toggleItem(p, "a", "tried");
  writePersonal(p);
  expect(readPersonal().data.items.a).toEqual({ favorite: true, tried: true });
  expect(toggleItem(p, "a", "favorite").items.a.favorite).toBe(false);
});
it("adds and removes collection membership without duplicates", () => {
  const p = {
    ...initialPersonal,
    collections: [{ id: "c", name: "Styles", promptIds: [] }],
  };
  const added = toggleCollection(p, "c", "a");
  expect(added.collections[0].promptIds).toEqual(["a"]);
  expect(toggleCollection(added, "c", "a").collections[0].promptIds).toEqual(
    [],
  );
});
it("reports corrupted preferences without overwriting the original", () => {
  localStorage.setItem(storageKey, "broken");
  expect(readPersonal().error).toBeTruthy();
  expect(localStorage.getItem(storageKey)).toBe("broken");
});
