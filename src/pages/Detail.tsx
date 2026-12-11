import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowDown, Copy } from "lucide-react";
import { useStore } from "../app/Store";
import { recordViewed } from "../lib/storage";
import {
  languageText,
  similarPrompts,
  type PromptEntry,
} from "../lib/core";
import { BeforeAfter } from "../components/Images";
import {
  CopyButton,
  Empty,
  LanguageToggle,
  Reference,
} from "../components/Controls";
import { PromptActions, PromptCard } from "../components/PromptCard";
export function PromptContent({
  entry,
  preview = false,
}: {
  entry: PromptEntry;
  preview?: boolean;
}) {
  const { personal, update, entries } = useStore();
  const raw = languageText(entry.prompt, personal.language);
  const related = similarPrompts(entry, entries);
  return (
    <>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">Prompt study · {entry.category}</span>
          <h1>{entry.title}</h1>
          <p>{entry.shortDescription}</p>
          <div className="detail-meta">
            {entry.styles.filter(Boolean).join(" · ")}
          </div>
        </div>
        {!preview && (
          <div className="detail-shortcuts">
            <a className="button primary" href="#prompt-text">
              Read prompt <ArrowDown size={15} />
            </a>
          </div>
        )}
      </div>
      <BeforeAfter entry={entry} />
      {entry.sample && (
        <p className="sample-note">
          Sample entry · Both images are AI-created examples, not a documented
          result of this exact prompt.
        </p>
      )}
      {!preview && <PromptActions entry={entry} />}
      <div className="detail-body">
        <div>
          <div
            className="prompt-section-heading"
            id={preview ? undefined : "prompt-text"}
            tabIndex={-1}
          >
            <h2>The prompt</h2>
            <LanguageToggle
              value={raw.language}
              languages={entry.languages}
              onChange={(l) => update((p) => ({ ...p, language: l }))}
            />
          </div>
          {raw.language !== personal.language && (
            <p className="muted">
              Showing {raw.language === "en" ? "English" : "Chinese"}; your
              preferred language is not available.
            </p>
          )}
          <section className="prompt-block">
            <div className="section-top">
              <CopyButton text={raw.text} shortcut={!preview} />
            </div>
            <p className="prompt-text" lang={raw.language}>
              {raw.text}
            </p>
          </section>
        </div>
        <aside className="detail-aside">
          <Reference entry={entry} />
          {entry.notes && (
            <div className="aside-section">
              <h3>Notes</h3>
              <p>{entry.notes}</p>
            </div>
          )}
          <div className="aside-section">
            <h3>Filed under</h3>
            <div className="tags">
              {entry.tags.map((t) => (
                <Link key={t} to={`/?search=${encodeURIComponent(t)}`}>
                  {t}
                </Link>
              ))}
            </div>
          </div>
          {!preview && (
            <>
              <div className="aside-section">
                <h3>In your workspace</h3>
                <p>Edit examples or start a new draft from this prompt.</p>
                <div className="button-row">
                  <Link className="button" to={`/tools/add?edit=${entry.slug}`}>
                    Edit images
                  </Link>
                  <Link
                    className="button"
                    to={`/tools/add?variant=${entry.slug}`}
                  >
                    <Copy size={15} />
                    Create variant
                  </Link>
                </div>
              </div>
              <label className="rating">
                Personal rating
                <select
                  value={personal.items[entry.id]?.rating ?? ""}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      items: {
                        ...p.items,
                        [entry.id]: {
                          ...p.items[entry.id],
                          rating: e.target.value as "" | "Good" | "Excellent",
                        },
                      },
                    }))
                  }
                >
                  <option value="">Not rated</option>
                  <option>Good</option>
                  <option>Excellent</option>
                </select>
              </label>
              <CopyButton
                label="Copy link"
                text={
                  new URL(
                    `${import.meta.env.BASE_URL}prompt/${entry.slug}`,
                    location.origin,
                  ).href
                }
              />
            </>
          )}
        </aside>
      </div>
      {!preview && related.length > 0 && (
        <section className="related">
          <h2>Keep exploring</h2>
          <div className="prompt-grid">
            {related.slice(0, 3).map((p) => (
              <PromptCard key={p.id} entry={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
export default function Detail() {
  const { slug } = useParams();
  const { state } = useLocation();
  const origin: string = state?.returnTo ?? "/";
  const { entries, update } = useStore();
  const entry = entries.find((p) => p.slug === slug);
  useEffect(() => {
    if (entry) update((p) => recordViewed(p, entry.id));
    window.scrollTo(0, 0);
  }, [entry?.id]);
  return entry ? (
    <>
      <Link
        className="back-link"
        to={origin}
        state={{ returnPrompt: entry.id }}
      >
        <ArrowLeft size={16} />
        {origin.startsWith("/collections/")
          ? "Back to collection"
          : "Back to gallery"}
      </Link>
      <PromptContent key={entry.id} entry={entry} />
    </>
  ) : (
    <Empty title="Prompt not found">
      <p>This link may belong to an unpublished draft.</p>
      <Link to="/" className="button">
        Browse library
      </Link>
    </Empty>
  );
}
