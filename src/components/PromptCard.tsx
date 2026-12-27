import { useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Heart,
  Bookmark,
  CircleCheck,
  Columns2,
  FolderPlus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useStore } from "../app/Store";
import { imagePairs, languageText, type PromptEntry } from "../lib/core";
import { toggleItem } from "../lib/storage";
import { ImagePair } from "./Images";
import { CopyButton } from "./Controls";
import { CollectionPicker } from "./CollectionPicker";
function FavoriteButton({ id, compact }: { id: string; compact: boolean }) {
  const { personal, update } = useStore();
  const favorite = !!personal.items[id]?.favorite;
  return (
    <button
      className={compact ? "icon-button" : "button"}
      type="button"
      aria-label="Favorite"
      title={favorite ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={favorite}
      onClick={() => update((p) => toggleItem(p, id, "favorite"))}
    >
      <Heart
        size={compact ? 21 : 18}
        fill={favorite ? "currentColor" : "none"}
      />
      {!compact && "Favorite"}
    </button>
  );
}

export function PromptActions({
  entry,
  compact = false,
  children,
}: {
  entry: PromptEntry;
  compact?: boolean;
  children?: React.ReactNode;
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
          { key: "tried", label: "Tried", Icon: CircleCheck },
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
      {children}
      {!compact && <FavoriteButton id={entry.id} compact={false} />}
      {compact ? (
        <button
          className="icon-button organize"
          aria-label="Organize"
          title="Organize and add to collection"
          type="button"
          aria-expanded={organizing}
          aria-controls={optionsId}
          onClick={() => setOrganizing(!organizing)}
        >
          <FolderPlus size={20} />
        </button>
      ) : (
        organizeActions
      )}
      <button
        type="button"
        className={compact ? "icon-button" : "button"}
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
        <Columns2 size={compact ? 20 : 18} />
        {!compact && "Compare"}
      </button>
      {compact && (
        <CopyButton text={languageText(entry.prompt, personal.language).text} />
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
  initialExample = 0,
}: {
  entry: PromptEntry;
  preview?: boolean;
  initialExample?: number;
}) {
  const [index, setIndex] = useState(initialExample);
  const location = useLocation();
  const returnTo =
    location.pathname === "/" || location.pathname.startsWith("/collections/")
      ? location.pathname + location.search
      : undefined;
  const pairs = imagePairs(entry);
  const current = Math.min(index, pairs.length - 1);
  const link = {
    to: `/prompt/${entry.slug}`,
    state: { returnTo, example: current },
  };
  const images = (
    <ImagePair entry={entry} pair={pairs[current]} thumbnail={!preview} />
  );
  const navigation = pairs.length > 1 && (
    <div className="card-example-nav">
      <button
        type="button"
        aria-label={`Previous example for ${entry.title}`}
        onClick={() => setIndex((current + pairs.length - 1) % pairs.length)}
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
  );
  return (
    <article className="prompt-card" data-testid="prompt-card">
      <div className="card-visual">
        {preview ? (
          images
        ) : (
          <Link
            className="card-image-link"
            {...link}
            aria-label={`View ${entry.title}`}
          >
            {images}
          </Link>
        )}
      </div>
      <div className="card-heading">
        <div>
          <h2>
            {preview ? (
              entry.title
            ) : (
              <Link id={`card-${entry.id}`} {...link}>
                {entry.title}
              </Link>
            )}
          </h2>
          <p className="card-meta">
            {entry.styles.slice(0, 2).join(" · ") || entry.category}
            {entry.sample && " · Sample"}
          </p>
        </div>
        {!preview && <FavoriteButton id={entry.id} compact />}
      </div>
      {preview ? (
        navigation
      ) : (
        <PromptActions entry={entry} compact>
          {navigation}
        </PromptActions>
      )}
    </article>
  );
}
