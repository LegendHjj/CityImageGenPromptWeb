import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  SlidersHorizontal,
  Grid2X2,
  Grid3X3,
  X,
  Heart,
  Bookmark,
  CircleCheck,
  Clock3,
  Layers,
} from "lucide-react";
import { useStore } from "../app/Store";
import {
  imagePairs,
  selectPrompts,
  type Filters,
  type PromptEntry,
} from "../lib/core";
import { PromptCard } from "../components/PromptCard";
import { Empty, Modal } from "../components/Controls";
export const statuses = [
  ["all", "All prompts"],
  ["favorite", "Favorites"],
  ["want", "Want to try"],
  ["tried", "Tried"],
  ["recent", "Recently viewed"],
] as const;
export const statusIcons = {
  all: Layers,
  favorite: Heart,
  want: Bookmark,
  tried: CircleCheck,
  recent: Clock3,
};
const filterKeys = [
  "style",
  "category",
  "language",
  "featured",
  "rating",
] as const;
function filterLabel(key: string, value: string) {
  if (key === "featured") return "Featured only";
  if (key === "language") return { en: "English", zh: "中文" }[value] ?? value;
  return value;
}

export function Gallery({
  subset,
  title,
  description,
}: {
  subset?: PromptEntry[];
  title?: string;
  description?: string;
}) {
  const { entries, personal, update, dataErrors } = useStore();
  const [params, setParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const { returnPrompt, returnExample } = useLocation().state ?? {};
  useEffect(() => {
    if (returnPrompt) {
      const link = document.getElementById(`card-${returnPrompt}`);
      link?.focus({ preventScroll: true });
      link?.closest("article")?.scrollIntoView({ block: "center" });
    }
  }, [returnPrompt]);
  const filters = Object.fromEntries(params) as Filters;
  const activeFilters = filterKeys.filter((k) => filters[k]);
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    filterKeys.forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const source = subset ?? entries;
  const results = selectPrompts(source, filters, personal.items);
  const examples = results.reduce(
    (count, p) => count + imagePairs(p).length,
    0,
  );
  const options = (values: (string | undefined)[]) =>
    [...new Set(values.filter((v): v is string => !!v))].sort();
  const activeCount = activeFilters.filter((k) => k !== "style").length;
  const select = (key: string, label: string, values: string[]) => (
    <label className="filter-select">
      <span className={key === "style" ? "sr-only" : ""}>{label}</span>
      <select
        aria-label={label}
        value={params.get(key) ?? ""}
        onChange={(e) => set(key, e.target.value)}
      >
        <option value="">All {label.toLowerCase()}</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {filterLabel(key, v)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className="gallery-options">
        <div className="gallery-heading">
          <h1>{title ?? "Prompt gallery"}</h1>
          {description && <p>{description}</p>}
          <p className="results-label" aria-live="polite">
            {results.length} prompt{results.length === 1 ? "" : "s"}
            {filters.search && ` matching “${filters.search}”`}
            <span aria-hidden="true">·</span>
            {examples} paired example{examples === 1 ? "" : "s"}
          </p>
        </div>
        {dataErrors.length > 0 && (
          <p className="error">
            {dataErrors.length} invalid published entries were skipped. Check
            the source data.
          </p>
        )}
        <div className="gallery-toolbar">
          <nav className="status-tabs" aria-label="Prompt status">
            {statuses.map(([key, label]) => {
              const Icon = statusIcons[key];
              return (
                <button
                  key={key}
                  aria-label={label}
                  title={label}
                  aria-pressed={(filters.status ?? "all") === key}
                  onClick={() => set("status", key === "all" ? "" : key)}
                >
                  <Icon size={19} /> <span>{label}</span>
                </button>
              );
            })}
          </nav>
          <div className="toolbar-group">
            {select(
              "style",
              "Styles",
              options(source.flatMap((p) => p.styles)),
            )}
            <button className="button" onClick={() => setFilterOpen(true)}>
              <SlidersHorizontal size={18} />
              Filters{activeCount > 0 && ` (${activeCount})`}
            </button>
            <select
              aria-label="Sort prompts"
              value={filters.sort ?? "newest"}
              onChange={(e) => set("sort", e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="az">A–Z</option>
              <option value="recent">Recently viewed</option>
              <option value="favorites">Favorites first</option>
            </select>
            <div className="density">
              <button
                className="icon-button"
                aria-label="Comfortable view"
                aria-pressed={personal.density === "comfortable"}
                onClick={() =>
                  update((p) => ({ ...p, density: "comfortable" }))
                }
              >
                <Grid2X2 size={19} />
              </button>
              <button
                className="icon-button"
                aria-label="Compact view"
                aria-pressed={personal.density === "compact"}
                onClick={() => update((p) => ({ ...p, density: "compact" }))}
              >
                <Grid3X3 size={19} />
              </button>
            </div>
          </div>
        </div>
      </div>
      {activeFilters.length > 0 && (
        <div className="results-bar">
          {activeFilters.map((k) => (
            <button
              key={k}
              className="filter-chip"
              aria-label={`Remove ${k} filter`}
              onClick={() => set(k, "")}
            >
              {filterLabel(k, filters[k]!)} <X size={13} />
            </button>
          ))}
        </div>
      )}
      {results.length ? (
        <div className={`prompt-grid ${personal.density}`}>
          {results.map((p) => (
            <PromptCard
              key={p.id}
              entry={p}
              initialExample={returnPrompt === p.id ? returnExample : 0}
            />
          ))}
        </div>
      ) : (
        <Empty
          title={
            filters.search || activeFilters.length
              ? "No matching prompts"
              : "No prompts here yet"
          }
        >
          <p>
            {filters.search || activeFilters.length
              ? "Try a different search or remove a filter to broaden your results."
              : subset
                ? "On a gallery card, use the folder icon to add a prompt to this collection."
                : "Tap the heart to save a favorite, or use the folder icon to track prompts you want to try. Recently viewed fills up as you open prompts."}
          </p>
          {filters.search || activeFilters.length ? (
            <button
              className="button"
              onClick={() => {
                const next = new URLSearchParams(params);
                [...filterKeys, "search"].forEach((k) => next.delete(k));
                setParams(next, { replace: true });
              }}
            >
              Reset search and filters
            </button>
          ) : (
            <Link to="/" className="button">
              Browse all prompts
            </Link>
          )}
        </Empty>
      )}
      {filterOpen && (
        <Modal title="Filter your library" onClose={() => setFilterOpen(false)}>
          <div className="form-grid">
            {select(
              "category",
              "Categories",
              options(source.map((p) => p.category)),
            )}
            {select(
              "language",
              "Languages",
              options(source.flatMap((p) => p.languages)),
            )}
            {select("rating", "Ratings", ["Good", "Excellent"])}
            <label className="check-label">
              <input
                type="checkbox"
                checked={!!filters.featured}
                onChange={(e) =>
                  set("featured", e.target.checked ? "true" : "")
                }
              />
              Featured only
            </label>
          </div>
          <div className="dialog-footer">
            <button className="text-button" onClick={clearFilters}>
              Clear all filters
            </button>
            <button
              className="button primary"
              onClick={() => setFilterOpen(false)}
            >
              Show {results.length} prompts
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
