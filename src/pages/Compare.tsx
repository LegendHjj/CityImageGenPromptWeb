import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useStore } from "../app/Store";
import { languageText } from "../lib/core";
import { Image } from "../components/Images";
import {
  CopyButton,
  Empty,
  LanguageToggle,
  Reference,
} from "../components/Controls";
export default function Compare() {
  const { entries, personal, update } = useStore();
  const selected = personal.compare
    .map((id) => entries.find((p) => p.id === id))
    .filter((p) => !!p);
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">Prompt comparison</span>
          <h1>Side by side</h1>
          <p>
            {selected.length > 1
              ? `Comparing ${selected.length} prompts. Review their results and copy the style you want to try.`
              : "Choose two to four prompts to compare their images and text."}
          </p>
        </div>
        <LanguageToggle
          value={personal.language}
          languages={["en", "zh"]}
          onChange={(l) => update((p) => ({ ...p, language: l }))}
        />
      </div>
      {selected.length < 2 ? (
        <Empty title="Choose at least two prompts">
          <p>
            {selected.length === 1
              ? `“${selected[0].title}” is selected. Choose another prompt in the gallery.`
              : "Use Select for comparison on two gallery cards to start."}
          </p>
          <Link to="/" className="button">
            Browse prompts
          </Link>
        </Empty>
      ) : (
        <div
          className="compare-scroll"
          role="region"
          aria-label="Selected prompts, side by side"
          tabIndex={0}
        >
          <p className="compare-hint">Swipe sideways to see each prompt.</p>
          <div
            className="compare-grid"
            style={{
              gridTemplateColumns: `repeat(${selected.length}, minmax(280px, 1fr))`,
            }}
          >
            {selected.map((p) => {
              const raw = languageText(p.prompt, personal.language);
              return (
                <article className="compare-column" key={p.id}>
                  <div className="section-top">
                    <h2>
                      <Link to={`/prompt/${p.slug}`}>{p.title}</Link>
                    </h2>
                    <button
                      className="icon-button"
                      aria-label={`Remove ${p.title} from comparison`}
                      onClick={() =>
                        update((v) => ({
                          ...v,
                          compare: v.compare.filter((id) => id !== p.id),
                        }))
                      }
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <Image
                    src={p.afterImage}
                    alt={`${p.title} result`}
                    label="After"
                  />
                  <Image
                    src={p.beforeImage}
                    alt={`${p.title} reference`}
                    label="Before"
                  />
                  <p className="detail-meta">
                    {[p.category, ...p.styles].filter(Boolean).join(" · ")}
                  </p>
                  <p className="muted">
                    {p.tags.join(" · ")} · {p.languages.join(" / ")}
                  </p>
                  <CopyButton text={raw.text} />
                  <details>
                    <summary>
                      Prompt · {raw.language.toUpperCase()}
                    </summary>
                    <p className="prompt-text">{raw.text}</p>
                  </details>
                  <Reference entry={p} />
                </article>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
