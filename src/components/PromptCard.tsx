import { useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Heart,
  Bookmark,
  Check,
  Columns2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers2,
} from "lucide-react";
import { useStore } from "../app/Store";
import { imagePairs, languageText, type PromptEntry } from "../lib/core";
import { toggleItem } from "../lib/storage";
import { ImagePair } from "./Images";
import { CopyButton } from "./Controls";
import { CollectionPicker } from "./CollectionPicker";
export function PromptActions({
  entry,
  compact = false,
}: {
  entry: PromptEntry;
  compact?: boolean;
}) {
  const { personal, update, notify } = useStore();
  const item = personal.items[entry.id] ?? {};
  const selected = personal.compare.includes(entry.id);
  const [organizing, setOrganizing] = useState(false);
  const optionsId = useId();
  const organizeActions = (
    <>
      {(
        [
          { key: "want", label: "Want to try", Icon: Bookmark },
          { key: "tried", label: "Tried", Icon: Check },
        ] as const
      ).map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          className="button"
          aria-pressed={!!item[key]}
          onClick={() => update((p) => toggleItem(p, entry.id, key))}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
      <CollectionPicker promptId={entry.id} />
    </>
  );
  return (
    <div className={`prompt-actions ${compact ? "compact-actions" : ""}`}>
      <button
        className={compact ? "icon-button" : "button"}
        type="button"
        aria-label="Favorite"
        title="Favorite"
        aria-pressed={!!item.favorite}
        onClick={() => update((p) => toggleItem(p, entry.id, "favorite"))}
      >
        <Heart size={16} fill={item.favorite ? "currentColor" : "none"} />
        {!compact && "Favorite"}
      </button>
      {compact ? (
        <button
          className="card-tool"
          type="button"
          aria-expanded={organizing}
          aria-controls={optionsId}
          onClick={() => setOrganizing(!organizing)}
        >
          Organize <ChevronDown size={13} />
        </button>
      ) : (
        organizeActions
      )}
      <button
        type="button"
        className={compact ? "card-tool" : "button"}
        title="Select for comparison"
        aria-label="Select for comparison"
        aria-pressed={selected}
        onClick={() => {
          if (!selected && personal.compare.length >= 4) {
            notify(
              "Compare up to four prompts. Remove a selection to add another.",
            );
            return;
          }
          update((p) => ({
            ...p,
            compare: selected
              ? p.compare.filter((id) => id !== entry.id)
              : [...p.compare, entry.id],
          }));
        }}
      >
        <Columns2 size={16} />
        Compare
      </button>
      {compact && (
        <CopyButton
          shortLabel="Copy"
          text={languageText(entry.prompt, personal.language).text}
        />
      )}
      {compact && (
        <div className="organize-actions" id={optionsId} hidden={!organizing}>
          {organizeActions}
        </div>
      )}
    </div>
  );
}
export function PromptCard({
  entry,
  preview = false,
}: {
  entry: PromptEntry;
  preview?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const location = useLocation();
  const returnTo =
    location.pathname === "/" || location.pathname.startsWith("/collections/")
      ? location.pathname + location.search
      : undefined;
  const pairs = imagePairs(entry);
  const current = Math.min(index, pairs.length - 1);
  return (
    <article className="prompt-card" data-testid="prompt-card">
      <div className="card-visual">
        {preview ? (
          <ImagePair entry={entry} pair={pairs[current]} />
        ) : (
          <Link
            className="card-image-link"
            to={`/prompt/${entry.slug}`}
            state={{ returnTo }}
            aria-label={`View ${entry.title}`}
          >
            <ImagePair entry={entry} pair={pairs[current]} />
          </Link>
        )}
      </div>
      <div className="card-index-row">
        <span className="card-category">
          <Layers2 size={12} />
          {entry.category}
        </span>
        {pairs.length > 1 && (
          <div className="card-example-nav">
            <button
              type="button"
              aria-label={`Previous example for ${entry.title}`}
              onClick={() =>
                setIndex((current + pairs.length - 1) % pairs.length)
              }
            >
              <ChevronLeft size={17} />
            </button>
            <span
              aria-live="polite"
              aria-label={`Example ${current + 1} of ${pairs.length}`}
            >
              {current + 1} / {pairs.length}
            </span>
            <button
              type="button"
              aria-label={`Next example for ${entry.title}`}
              onClick={() => setIndex((current + 1) % pairs.length)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>
      <div className="card-heading">
        <h2>
          {preview ? (
            entry.title
          ) : (
            <Link
              id={`card-${entry.id}`}
              to={`/prompt/${entry.slug}`}
              state={{ returnTo }}
            >
              {entry.title}
            </Link>
          )}
        </h2>
      </div>
      <p className="card-description">
        {entry.shortDescription || entry.category}
      </p>
      <div className="card-meta">
        <span>{entry.styles.slice(0, 2).join(" · ")}</span>
        <span className="language-badge">
          {entry.languages.map((l) => (l === "en" ? "EN" : "中文")).join(" / ")}
        </span>
        {entry.sample && <span className="sample-label">Sample</span>}
      </div>
      {!preview && <PromptActions entry={entry} compact />}
    </article>
  );
}
