import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Save, Download, Eye, Plus, Trash2 } from "lucide-react";
import { useStore } from "../app/Store";
import {
  publishingEntry,
  normalizeTags,
  promptSchema,
  referenceSchema,
  slugify,
  type PromptEntry,
  type Language,
} from "../lib/core";
import { listDrafts, saveDrafts, type Draft } from "../lib/storage";
import { codexBundle, codexInstruction, download, json } from "../lib/export";
import { CopyButton, Modal } from "../components/Controls";
import { ImageUpload } from "../components/ImageUpload";
import { PromptCard } from "../components/PromptCard";
import { PromptContent } from "./Detail";
function blank(): PromptEntry {
  return {
    id: crypto.randomUUID(),
    slug: "",
    title: "",
    shortDescription: "",
    beforeImage: "",
    afterImage: "",
    prompt: { en: "", zh: "" },
    category: "Architecture",
    styles: [],
    tags: [],
    languages: [],
    createdAt: new Date().toISOString().slice(0, 10),
    featured: false,
    notes: "",
  };
}
const extension = (b: Blob) =>
  b.type === "image/jpeg" ? "jpg" : b.type === "image/png" ? "png" : "webp";
export default function Manager() {
  const { entries, notify } = useStore();
  const [params, setParams] = useSearchParams();
  const [entry, setEntry] = useState<PromptEntry>(blank);
  const [before, setBefore] = useState<Blob>();
  const [after, setAfter] = useState<Blob>();
  const [extraImages, setExtraImages] = useState<
    { before?: Blob; after?: Blob }[]
  >([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draftId, setDraftId] = useState<string>();
  const [slugManual, setSlugManual] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [urls, setUrls] = useState({
    before: "",
    after: "",
    extra: [] as { before: string; after: string }[],
  });
  const [dirty, setDirty] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [deleteId, setDeleteId] = useState("");
  useEffect(() => {
    const beforeURL = before ? URL.createObjectURL(before) : "",
      afterURL = after ? URL.createObjectURL(after) : "";
    const extraURLs = extraImages.map((pair) => ({
      before: pair.before ? URL.createObjectURL(pair.before) : "",
      after: pair.after ? URL.createObjectURL(pair.after) : "",
    }));
    setUrls({ before: beforeURL, after: afterURL, extra: extraURLs });
    return () => {
      if (beforeURL) URL.revokeObjectURL(beforeURL);
      if (afterURL) URL.revokeObjectURL(afterURL);
      extraURLs.forEach((pair) => {
        if (pair.before) URL.revokeObjectURL(pair.before);
        if (pair.after) URL.revokeObjectURL(pair.after);
      });
    };
  }, [before, after, extraImages]);
  useEffect(() => {
    const handle = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
  }, [dirty]);
  useEffect(() => {
    let active = true;
    listDrafts()
      .then((all) => {
        if (!active) return;
        setDrafts(all);
        const editing = entries.find((v) => v.slug === params.get("edit"));
        const d = all.find(
          (v) =>
            v.id === params.get("draft") ||
            (editing && v.entry.id === editing.id && v.entry.slug === editing.slug),
        );
        const original = entries.find((v) => v.slug === params.get("variant"));
        if (d) {
          setEntry(d.entry);
          setBefore(d.before);
          setAfter(d.after);
          setExtraImages(
            (d.entry.imagePairs ?? []).map((_, index) =>
              d.extraImages?.[index] ?? {},
            ),
          );
          setDraftId(d.id);
          setSlugManual(true);
        } else if (editing) {
          setEntry(editing);
          setDraftId(undefined);
          setBefore(undefined);
          setAfter(undefined);
          setExtraImages((editing.imagePairs ?? []).map(() => ({})));
          setSlugManual(true);
        } else if (original) {
          const copy = {
            ...original,
            id: crypto.randomUUID(),
            slug: `${original.slug}-variant-${crypto.randomUUID().slice(0, 4)}`,
            title: `${original.title} — variant`,
            sample: false,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          setEntry(copy);
          setDraftId(undefined);
          setBefore(undefined);
          setAfter(undefined);
          setExtraImages((original.imagePairs ?? []).map(() => ({})));
          setSlugManual(true);
        } else {
          setEntry(blank());
          setDraftId(undefined);
          setBefore(undefined);
          setAfter(undefined);
          setExtraImages([]);
          setSlugManual(false);
        }
        setDirty(false);
        setLoaded(true);
      })
      .catch((e) => {
        setErrors([String(e)]);
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [params.get("draft"), params.get("variant"), params.get("edit")]);
  const change = (patch: Partial<PromptEntry>) => {
    setEntry((e) => ({ ...e, ...patch }));
    setDirty(true);
  };
  const changeReference = (patch: Partial<NonNullable<PromptEntry["reference"]>>) =>
    change({ reference: { platform: "Threads", url: "", ...entry.reference, ...patch } });
  const updateExtra = (
    index: number,
    side: "before" | "after",
    blob: Blob | undefined,
  ) => {
    setExtraImages((current) => {
      const next = [...current];
      next[index] = { ...next[index], [side]: blob };
      return next;
    });
    const key = side === "before" ? "beforeImage" : "afterImage";
    change({
      imagePairs: entry.imagePairs?.map((pair, i) =>
        i === index ? { ...pair, [key]: "" } : pair,
      ),
    });
  };
  const prepared: PromptEntry = {
    ...publishingEntry(entry),
    reference:
      entry.reference &&
      (entry.reference.url.trim() || entry.reference.author?.trim() || entry.reference.notes?.trim())
        ? entry.reference
        : undefined,
    languages: (["en", "zh"] as Language[]).filter((l) =>
      entry.prompt[l]?.trim(),
    ),
    beforeImage: before
      ? `/images/prompts/${entry.slug}/before.${extension(before)}`
      : entry.beforeImage,
    afterImage: after
      ? `/images/prompts/${entry.slug}/after.${extension(after)}`
      : entry.afterImage,
    imagePairs: entry.imagePairs?.map((pair, index) => ({
      beforeImage: extraImages[index]?.before
        ? `/images/prompts/${entry.slug}/before-${index + 2}.${extension(extraImages[index].before)}`
        : pair.beforeImage,
      afterImage: extraImages[index]?.after
        ? `/images/prompts/${entry.slug}/after-${index + 2}.${extension(extraImages[index].after)}`
        : pair.afterImage,
    })),
  };
  const visual = {
    ...prepared,
    beforeImage: urls.before || prepared.beforeImage,
    afterImage: urls.after || prepared.afterImage,
    imagePairs: prepared.imagePairs?.map((pair, index) => ({
      beforeImage: urls.extra[index]?.before || pair.beforeImage,
      afterImage: urls.extra[index]?.after || pair.afterImage,
    })),
  };
  const editingPublished = entries.some(
    (p) => p.id === prepared.id && p.slug === prepared.slug,
  );
  const duplicate =
    entries.some(
      (p) =>
        (p.id === prepared.id || p.slug === prepared.slug) &&
        !(p.id === prepared.id && p.slug === prepared.slug),
    ) ||
    drafts.some(
      (d) =>
        d.id !== draftId &&
        (d.entry.id === prepared.id || d.entry.slug === prepared.slug),
    );
  const publishable =
    promptSchema.safeParse(prepared).success &&
    !!prepared.beforeImage &&
    !!prepared.afterImage &&
    !duplicate;
  const draft = (): Draft => ({
    id: draftId ?? entry.id,
    entry: prepared,
    before,
    after,
    extraImages: extraImages.length ? extraImages : undefined,
    savedAt: new Date().toISOString(),
  });
  const check = () => {
    const r = promptSchema.safeParse(prepared);
    const issues = r.success
      ? []
      : r.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`);
    if (!prepared.afterImage)
      issues.push("After image is required before publishing.");
    if (!prepared.beforeImage)
      issues.push("Before image is required for a complete publishing bundle.");
    if (duplicate)
      issues.push(
        "This ID or slug belongs to another prompt or draft. Choose a unique slug or open the published prompt for editing.",
      );
    setErrors(issues);
    return issues.length === 0;
  };
  const save = async () => {
    setBusy(true);
    try {
      const d = draft();
      await saveDrafts([d]);
      setDraftId(d.id);
      setDrafts(await listDrafts());
      setDirty(false);
      setParams({ draft: d.id }, { replace: true });
      notify(
        "Draft saved on this device. Export it when you are ready to publish.",
      );
    } catch (e) {
      setErrors([String(e)]);
    } finally {
      setBusy(false);
    }
  };
  const exportZip = async () => {
    if (!check()) return;
    setBusy(true);
    try {
      download(
        await codexBundle(draft(), editingPublished),
        `${entry.slug}-codex.zip`,
      );
      notify(
        "Codex bundle exported. Give the ZIP to Codex to publish this entry.",
      );
    } catch (e) {
      setErrors([String(e)]);
    } finally {
      setBusy(false);
    }
  };
  const field = (
    key:
      "title" | "shortDescription" | "slug" | "category" | "notes",
    label: string,
    required = false,
  ) => (
    <label>
      {label}
      {required ? " *" : ""}
      {key === "notes" ? (
        <textarea
          value={entry[key] ?? ""}
          onChange={(e) => change({ [key]: e.target.value })}
        />
      ) : (
        <input
          required={required}
          value={entry[key] ?? ""}
          list={key === "category" ? "categories" : undefined}
          onChange={(e) => {
            const value = e.target.value;
            if (key === "title")
              change({
                title: value,
                ...(!slugManual ? { slug: slugify(value) } : {}),
              });
            else {
              if (key === "slug") setSlugManual(true);
              change({ [key]: value });
            }
          }}
        />
      )}
    </label>
  );
  const promptEditor = (
    <div className="form-grid">
      {(["en", "zh"] as const).map((language) => (
        <label key={language}>
          {language === "en" ? "English prompt" : "Chinese prompt"}
          <textarea
            rows={7}
            value={entry.prompt[language] ?? ""}
            onChange={(event) =>
              change({ prompt: { ...entry.prompt, [language]: event.target.value } })
            }
          />
        </label>
      ))}
    </div>
  );
  if (!loaded) return <p>Opening your editor…</p>;
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">Workspace / Editor</span>
          <h1>{editingPublished ? "Edit prompt" : "Prompt Manager"}</h1>
          <p>
            {editingPublished
              ? "Add more examples or refine this prompt, then export the update."
              : "Prepare your prompt text and image examples, then save a draft."}
          </p>
        </div>
        <div className="button-row">
          <Link className="button" to="/tools/library">View drafts</Link>
          <button className="button primary" disabled={busy} onClick={save}><Save size={16} />Save draft</button>
        </div>
      </div>
      <div className="local-notice">
        <span className="draft-dot" />
        {dirty ? "Unsaved changes" : draftId ? "Saved draft" : editingPublished ? "Editing a published prompt" : "New draft"} · Drafts are stored in this browser.
      </div>
      <nav className="editor-links" aria-label="Editor sections">
        <a href="#essentials">Essentials</a>
        <a href="#examples">Image examples</a>
        <a href="#prompt">Prompt text</a>
        <a href="#export">Preview &amp; export</a>
      </nav>
      <div className="manager-layout">
        <div className="editor">
          <section className="editor-section" id="essentials">
            <h2>The essentials</h2>
            {field("title", "Title", true)}
            {field("shortDescription", "Short description")}
            <div className="form-grid">
              {field("slug", "Slug", true)}
              {field("category", "Category", true)}
            </div>
            <datalist id="categories">
              {[...new Set(entries.map((p) => p.category))].map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </section>
          <section className="editor-section" id="examples">
            <h2>Before & after</h2>
            <p className="muted">
              Add matched image pairs to show this style on more subjects.
              Visitors can move between examples with the arrows.
            </p>
            <h3>Example 1</h3>
            <div className="upload-grid">
              <ImageUpload
                label="Before"
                blob={before}
                path={entry.beforeImage}
                onChange={(b) => {
                  setBefore(b);
                  change({ beforeImage: "" });
                }}
              />
              <ImageUpload
                label="After"
                blob={after}
                path={entry.afterImage}
                onChange={(b) => {
                  setAfter(b);
                  change({ afterImage: "" });
                }}
              />
            </div>
            {entry.imagePairs?.map((pair, index) => (
              <div className="extra-example" key={index}>
                <div className="section-top">
                  <h3>Example {index + 2}</h3>
                  <button
                    type="button"
                    className="text-button"
                    aria-label={`Remove example ${index + 2}`}
                    onClick={() => {
                      const next = entry.imagePairs!.filter((_, i) => i !== index);
                      change({ imagePairs: next.length ? next : undefined });
                      setExtraImages((current) =>
                        current.filter((_, i) => i !== index),
                      );
                    }}
                  >
                    <Trash2 size={15} /> Remove example
                  </button>
                </div>
                <div className="upload-grid">
                  <ImageUpload
                    label={`Before ${index + 2}`}
                    blob={extraImages[index]?.before}
                    path={pair.beforeImage}
                    onChange={(blob) => updateExtra(index, "before", blob)}
                  />
                  <ImageUpload
                    label={`After ${index + 2}`}
                    blob={extraImages[index]?.after}
                    path={pair.afterImage}
                    onChange={(blob) => updateExtra(index, "after", blob)}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="button"
              onClick={() => {
                change({
                  imagePairs: [
                    ...(entry.imagePairs ?? []),
                    { beforeImage: "", afterImage: "" },
                  ],
                });
                setExtraImages((current) => [
                  ...(entry.imagePairs ?? []).map((_, index) => current[index] ?? {}),
                  {},
                ]);
              }}
            >
              <Plus size={15} /> Add another example
            </button>
          </section>
          <section className="editor-section" id="prompt">
            <h2>Prompt text</h2>
            <p className="muted">
              Write for any supplied building or reference image. Add at least one language.
            </p>
            {promptEditor}
          </section>
          <section className="editor-section">
            <h2>Metadata</h2>
            <div className="form-grid">
              {(["styles", "tags"] as const).map((k) => (
                <label key={k}>
                  {k === "styles" ? "Styles" : "Tags"}{" "}
                  <small>comma separated</small>
                  <input
                    list={k}
                    value={entry[k].join(", ")}
                    onChange={(e) =>
                      change({
                        [k]: e.target.value
                          .split(",")
                          .map((v) => v.trimStart()),
                      })
                    }
                    onBlur={() =>
                      change({ [k]: normalizeTags(entry[k].join(",")) })
                    }
                  />
                  <datalist id={k}>
                    {[...new Set(entries.flatMap((p) => p[k]))].map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                </label>
              ))}
            </div>
            {field("notes", "Personal notes")}
            <div className="form-grid">
              <label>
                Created date
                <input
                  type="date"
                  value={entry.createdAt}
                  onChange={(e) => change({ createdAt: e.target.value })}
                />
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={!!entry.featured}
                  onChange={(e) => change({ featured: e.target.checked })}
                />
                Featured prompt
              </label>
            </div>
          </section>
          <section className="editor-section">
            <h2>Reference (optional)</h2>
            <p className="muted">Credit the account that shared this prompt and link to its post.</p>
            <div className="form-grid">
              <label>
                Reference platform
                <select
                  value={entry.reference?.platform ?? "Threads"}
                  onChange={(event) => changeReference({
                    platform: event.target.value as NonNullable<PromptEntry["reference"]>["platform"],
                  })}
                >
                  {referenceSchema.shape.platform.options.map((platform) => (
                    <option key={platform}>{platform}</option>
                  ))}
                </select>
              </label>
              <label>
                Reference URL
                <input
                  type="url"
                  placeholder="https://…"
                  value={entry.reference?.url ?? ""}
                  onChange={(event) => changeReference({ url: event.target.value })}
                />
              </label>
              <label>
                Reference account
                <input
                  placeholder="@account"
                  value={entry.reference?.author ?? ""}
                  onChange={(event) => changeReference({ author: event.target.value })}
                />
              </label>
              <label>
                Reference notes
                <input
                  value={entry.reference?.notes ?? ""}
                  onChange={(event) => changeReference({ notes: event.target.value })}
                />
              </label>
            </div>
          </section>
          <details className="editor-section">
            <summary>View generated JSON</summary>
            <pre>{json(prepared)}</pre>
            <div className="button-row">
              <CopyButton
                text={publishable ? json(prepared) : ""}
                label="Copy JSON"
              />
              <button
                className="button"
                onClick={() => {
                  if (check()) download(json(prepared), `${entry.slug}.json`);
                }}
              >
                Download JSON
              </button>
            </div>
          </details>
        </div>
        <aside className="manager-preview" id="export">
          <div className="sticky-preview">
            <div className="section-top">
              <h2>Live preview</h2>
              <span className="sample-label">Draft</span>
            </div>
            <PromptCard
              entry={{ ...visual, title: entry.title || "Your prompt title" }}
              preview
            />
            <button className="button full" onClick={() => setPreview(true)}>
              <Eye size={16} />
              Full detail preview
            </button>
            <div className="publish-box">
              <h3>Export for publishing</h3>
              <p>
                Save changes on this device, or download the images and prompt together for publishing.
              </p>
              {errors.length > 0 && (
                <div role="alert" className="error-list">
                  {errors.map((e, i) => (
                    <p key={i}>{e}</p>
                  ))}
                </div>
              )}
              <button className="button full" disabled={busy} onClick={save}><Save size={16} />Save changes</button>
              <button
                className="button primary full"
                disabled={busy}
                onClick={exportZip}
              >
                <Download size={16} />
                Export for Codex
              </button>
              <CopyButton
                text={
                  publishable
                    ? codexInstruction(prepared, editingPublished)
                    : ""
                }
                label="Copy Codex instruction"
              />
            </div>
            {drafts.length > 0 && (
              <details className="draft-list">
                <summary>Saved drafts ({drafts.length})</summary>
                {drafts.map((d) => (
                  <div key={d.id}>
                    <Link to={`/tools/add?draft=${d.id}`}>
                      {d.entry.title || "Untitled draft"}
                    </Link>
                    <button
                      className="icon-button"
                      aria-label={`Delete draft ${d.entry.title}`}
                      onClick={() => setDeleteId(d.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </details>
            )}
          </div>
        </aside>
      </div>
      {preview && (
        <Modal title="Draft preview" wide onClose={() => setPreview(false)}>
          <PromptContent entry={visual} preview />
        </Modal>
      )}
      {deleteId && (
        <Modal title="Delete this draft?" onClose={() => setDeleteId("")}>
          <p>This removes its locally saved content and images.</p>
          <button
            className="button danger"
            onClick={async () => {
              try {
                await saveDrafts([], [deleteId]);
                setDrafts(await listDrafts());
                if (deleteId === draftId) {
                  setDraftId(undefined);
                  setDirty(true);
                }
                setDeleteId("");
              } catch (e) {
                notify(String(e));
              }
            }}
          >
            Delete draft
          </button>
        </Modal>
      )}
    </>
  );
}
