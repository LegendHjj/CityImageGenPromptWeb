import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Copy,
  Link as LinkIcon,
  FileText,
  Folder,
} from "lucide-react";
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
  const { state } = useLocation();
  const origin: string = state?.returnTo ?? "/";
  const [example, setExample] = useState<number>(state?.example ?? 0);
  const raw = languageText(entry.prompt, personal.language);
  const related = similarPrompts(entry, entries);
  return (
    <>
      {!preview && (
        <div className="detail-nav">
          <Link
            className="back-link"
            to={origin}
            state={{ returnPrompt: entry.id, returnExample: example }}
          >
            <ChevronLeft size={19} />
            {origin.startsWith("/collections/")
              ? "Back to collection"
              : "Back to gallery"}
          </Link>
          <CopyButton
            label="Copy link"
            icon={LinkIcon}
            text={
              new URL(
                `${import.meta.env.BASE_URL}prompt/${entry.slug}`,
                location.origin,
              ).href
            }
          />
        </div>
      )}
      <div className="detail-heading">
        <h1>{entry.title}</h1>
        <p>{entry.shortDescription}</p>
      </div>
      <div className="detail-body">
        <div className="viewer">
          <BeforeAfter
            entry={entry}
            example={example}
            onExampleChange={setExample}
          />
          {entry.sample && (
            <p className="sample-note">
              Sample entry · Both images are AI-created examples. They may
              differ from the result of this exact prompt.
            </p>
          )}
          {!preview && <PromptActions entry={entry} />}
        </div>
        <section
          className="prompt-block"
          id={preview ? undefined : "prompt-text"}
        >
          <div className="section-top">
            <h2>The prompt</h2>
            <LanguageToggle
              value={raw.language}
              languages={entry.languages}
              onChange={(l) => update((p) => ({ ...p, language: l }))}
            />
          </div>
          {raw.language !== personal.language && (
            <p className="muted">
              Showing {raw.language === "en" ? "English" : "Chinese"} because
              your preferred language is unavailable.
            </p>
          )}
          <p
            key={raw.language}
            className="prompt-text"
            lang={raw.language}
            tabIndex={0}
          >
            {raw.text}
          </p>
          <div className="reader-actions">
            <CopyButton
              key={raw.language}
              text={raw.text}
              shortcut={!preview}
            />
          </div>
        </section>
      </div>
      <aside className="detail-aside">
        <Reference entry={entry} />
        <div className="aside-section">
          {entry.notes && (
            <>
              <h3>
                <FileText size={19} /> Notes
              </h3>
              <p>{entry.notes}</p>
            </>
          )}
          <div className="filed-under">
            <h3>Filed under</h3>
            <p>
              {[entry.category, ...entry.styles].filter(Boolean).join(" · ")}
            </p>
            <div className="tags">
              {entry.tags.map((t) => (
                <Link key={t} to={`/?search=${encodeURIComponent(t)}`}>
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </div>
        {!preview && (
          <div className="aside-section">
            <h3>
              <Folder size={19} /> In your workspace
            </h3>
            <p>Edit examples or start a new draft from this prompt.</p>
            <div className="button-row">
              <Link className="button" to={`/tools/add?edit=${entry.slug}`}>
                Edit images
              </Link>
              <Link className="button" to={`/tools/add?variant=${entry.slug}`}>
                <Copy size={15} />
                Create variant
              </Link>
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
          </div>
        )}
      </aside>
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
  const { entries, update } = useStore();
  const entry = entries.find((p) => p.slug === slug);
  useEffect(() => {
    if (entry) update((p) => recordViewed(p, entry.id));
    window.scrollTo(0, 0);
  }, [entry?.id]);
  return entry ? (
    <PromptContent key={entry.id} entry={entry} />
  ) : (
    <Empty title="Prompt not found">
      <p>This link may belong to an unpublished draft.</p>
      <Link to="/" className="button">
        Browse library
      </Link>
    </Empty>
  );
}
