import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Plus, Copy, Trash2 } from "lucide-react";
import { useStore } from "../app/Store";
import {
  publishingEntry,
  referenceSchema,
  resolveDuplicates,
  validateEntries,
  type DuplicatePolicy,
  type PromptEntry,
} from "../lib/core";
import {
  listDrafts,
  saveDrafts,
  personalSchema,
  type Draft,
} from "../lib/storage";
import {
  backupSchema,
  codexBundle,
  createBackup,
  download,
  json,
  restoreBackup,
} from "../lib/export";
import { Empty, Modal, Reference } from "../components/Controls";
export default function Library() {
  const { entries, personal, update, notify } = useStore();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [input, setInput] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [valid, setValid] = useState<PromptEntry[]>([]);
  const [backup, setBackup] = useState<unknown>();
  const [reviewed, setReviewed] = useState(false);
  const [policy, setPolicy] = useState<DuplicatePolicy>("skip");
  const [deleting, setDeleting] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("drafts");
  const refresh = async () => setDrafts(await listDrafts());
  useEffect(() => {
    refresh().catch((e) => setErrors([String(e)]));
  }, []);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };
  const validate = () => {
    setErrors([]);
    setValid([]);
    setBackup(undefined);
    setReviewed(true);
    try {
      const parsed: unknown = JSON.parse(input);
      if (parsed && typeof parsed === "object" && "kind" in parsed) {
        const b = backupSchema.safeParse(parsed);
        if (!b.success) {
          setErrors(
            b.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
          );
          return;
        }
        setBackup(b.data);
      } else {
        const personalResult = personalSchema.safeParse(parsed);
        if (personalResult.success) {
          setBackup({
            kind: "prompt-atlas-backup",
            version: 1,
            personal: personalResult.data,
          });
          return;
        }
        const r = validateEntries(parsed);
        setErrors(r.errors);
        setValid(r.entries);
      }
    } catch {
      setErrors([
        "Invalid JSON. Check quotation marks, commas, and brackets, then validate again.",
      ]);
    }
  };
  const conflicts = valid.filter((v) =>
    [...entries, ...drafts.map((d) => d.entry)].some(
      (p) => p.id === v.id || p.slug === v.slug,
    ),
  );
  const importEntries = async () => {
    if (
      policy === "replace" &&
      valid.some((v) => entries.some((p) => p.id === v.id || p.slug === v.slug))
    ) {
      throw new Error(
        "Published prompts cannot be replaced in the browser. Choose Create a copy or Skip, then publish repository changes with Codex.",
      );
    }
    const incoming = resolveDuplicates(
      valid,
      [...entries, ...drafts.map((d) => d.entry)],
      policy,
    );
    const ids =
      policy === "replace"
        ? drafts
            .filter((d) =>
              incoming.some(
                (p) => p.id === d.entry.id || p.slug === d.entry.slug,
              ),
            )
            .map((d) => d.id)
        : [];
    await saveDrafts(
      incoming.map((p) => ({
        id: crypto.randomUUID(),
        entry: p,
        savedAt: new Date().toISOString(),
      })),
      ids,
    );
    await refresh();
    notify(
      `${incoming.length} entries imported as local drafts. Published data is unchanged.`,
    );
    setValid([]);
    setReviewed(false);
  };
  const restore = async () => {
    const b = await restoreBackup(backup);
    const remove: string[] = [];
    const toSave: Draft[] = [];
    const used = [...drafts.map((d) => d.entry)];
    for (const d of b.drafts) {
      const existing = drafts.filter(
        (v) =>
          v.id === d.id ||
          v.entry.id === d.entry.id ||
          v.entry.slug === d.entry.slug,
      );
      if (existing.length && policy === "skip") continue;
      if (policy === "copy" && existing.length) {
        const [entry] = resolveDuplicates([d.entry], used, "copy");
        toSave.push({ ...d, id: crypto.randomUUID(), entry });
        used.push(entry);
      } else {
        toSave.push(d);
        used.push(d.entry);
        if (policy === "replace") remove.push(...existing.map((v) => v.id));
      }
    }
    await saveDrafts(toSave, remove);
    const saved = b.personal
      ? update(() => b.personal!)
      : b.collections
        ? update((p) => ({ ...p, collections: b.collections! }))
        : true;
    if (!saved)
      throw new Error(
        "Drafts were restored, but personal metadata could not be saved. Free browser storage and restore again.",
      );
    await refresh();
    setBackup(undefined);
    setReviewed(false);
    notify("Backup restored on this device.");
  };
  const exportBackup = async (kind: "all" | "drafts" | "collections") => {
    download(
      json(
        await createBackup(
          kind === "collections" ? [] : drafts,
          kind === "all" ? personal : undefined,
          kind === "collections" ? personal.collections : undefined,
        ),
      ),
      `prompt-atlas-${kind}-backup.json`,
    );
  };
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">Library tools</span>
          <h1>Workspace</h1>
          <p>
            Manage drafts, back up your library, and find prompt references.
          </p>
        </div>
        <Link to="/tools/add" className="button primary">
          <Plus size={16} />
          Add prompt
        </Link>
      </div>
      <div className="local-notice">
        Published prompts live in the repository. Drafts, collections and
        personal preferences live only in this browser.
      </div>
      <nav className="status-tabs" aria-label="Library tools">
        {[
          ["drafts", "Drafts"],
          ["backup", "Import & export"],
          ["references", "References"],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      {errors.length > 0 && (
        <div className="error-list" role="alert">
          {errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}
      {tab === "drafts" && (
        <>
          {drafts.length ? (
            <div className="draft-table">
              {drafts.map((d) => (
                <article key={d.id}>
                  <div>
                    <Link to={`/tools/add?draft=${d.id}`}>
                      <h2>{d.entry.title || "Untitled draft"}</h2>
                    </Link>
                    <p className="muted">
                      Local draft · Saved {new Date(d.savedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="button-row">
                    <Link className="button" to={`/tools/add?draft=${d.id}`}>
                      Edit / preview
                    </Link>
                    <button
                      className="icon-button"
                      aria-label={`Duplicate ${d.entry.title}`}
                      onClick={() =>
                        run(async () => {
                          const id = crypto.randomUUID();
                          await saveDrafts([
                            {
                              ...d,
                              id,
                              entry: {
                                ...d.entry,
                                id,
                                slug: `${d.entry.slug || "draft"}-copy-${id.slice(0, 4)}`,
                                title: `${d.entry.title} — copy`,
                              },
                              savedAt: new Date().toISOString(),
                            },
                          ]);
                          await refresh();
                        })
                      }
                    >
                      <Copy size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Export ${d.entry.title}`}
                      onClick={() =>
                        run(async () =>
                          download(
                            await codexBundle(d),
                            `${d.entry.slug}-codex.zip`,
                          ),
                        )
                      }
                    >
                      <Download size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Delete ${d.entry.title}`}
                      onClick={() => setDeleting(d.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty title="No saved drafts yet">
              <p>
                Add a prompt and save a draft. Images and text stay together,
                ready for later.
              </p>
              <Link className="button" to="/tools/add">
                Create a draft
              </Link>
            </Empty>
          )}
        </>
      )}
      {tab === "backup" && (
        <div className="library-columns">
          <section>
            <h2>Export & back up</h2>
            <p className="muted">
              Download your data before changing devices or clearing browser
              storage. Draft backups include uploaded images.
            </p>
            <div className="export-options">
              <button
                className="button"
                onClick={() => download(json(entries.map(publishingEntry)), "prompts.json")}
              >
                <Download size={16} />
                Export published JSON
              </button>
              <button
                className="button"
                onClick={() =>
                  download(json(personal), "personal-metadata.json")
                }
              >
                <Download size={16} />
                Export personal metadata
              </button>
              <button
                className="button"
                disabled={busy}
                onClick={() => run(() => exportBackup("collections"))}
              >
                <Download size={16} />
                Export collections
              </button>
              <button
                className="button"
                disabled={busy}
                onClick={() => run(() => exportBackup("drafts"))}
              >
                <Download size={16} />
                Export drafts
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => run(() => exportBackup("all"))}
              >
                <Download size={16} />
                Backup local library
              </button>
            </div>
          </section>
          <section>
            <h2>Import JSON</h2>
            <p className="muted">
              Paste an entry, multiple entries, or a Prompt Atlas backup.
              Imports become drafts until published.
            </p>
            <label className="file-import">
              Choose JSON file
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 100 * 1024 * 1024) {
                      setErrors([
                        "Backup is larger than 100 MB. Import smaller batches.",
                      ]);
                      return;
                    }
                    file
                      .text()
                      .then((t) => {
                        setInput(t);
                        setReviewed(false);
                        setValid([]);
                        setBackup(undefined);
                      })
                      .catch(() => setErrors(["The file could not be read."]));
                  }
                }}
              />
            </label>
            <label>
              JSON content
              <textarea
                rows={10}
                placeholder="Paste your JSON here…"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setReviewed(false);
                  setValid([]);
                  setBackup(undefined);
                }}
              />
            </label>
            <button className="button" onClick={validate}>
              Validate import
            </button>
            {reviewed && (
              <div className="import-review">
                <p>
                  {valid.length} valid entries · {errors.length} errors ·{" "}
                  {conflicts.length} duplicate warnings
                </p>
                {conflicts.length > 0 && (
                  <p className="muted">
                    Conflicts: {conflicts.map((p) => p.slug).join(", ")}.
                    Replace updates local drafts only; published entries still
                    require repository publishing.
                  </p>
                )}
                {(conflicts.length > 0 || !!backup) && (
                  <label>
                    Duplicate handling
                    <select
                      value={policy}
                      onChange={(e) =>
                        setPolicy(e.target.value as DuplicatePolicy)
                      }
                    >
                      <option value="skip">Skip duplicates</option>
                      <option value="copy">Create a copy</option>
                      <option value="replace">
                        Replace matching local drafts
                      </option>
                    </select>
                  </label>
                )}
                {valid.length > 0 && (
                  <div className="button-row">
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => run(importEntries)}
                    >
                      Import {valid.length} valid entries
                    </button>
                    <button
                      className="button"
                      onClick={() =>
                        download(json(valid.map(publishingEntry)), "validated-prompts.json")
                      }
                    >
                      Export valid JSON
                    </button>
                  </div>
                )}
                {!!backup && (
                  <>
                    <p className="warning">
                      Restoring replaces personal metadata or collections
                      included in this backup. Draft conflicts follow the option
                      above. Export your current library first if you want to
                      keep it.
                    </p>
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => run(restore)}
                    >
                      Confirm restore backup
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      {tab === "references" && (
        <section className="references">
          <h2>Prompt references</h2>
          {entries.filter((p) => referenceSchema.safeParse(p.reference).success).map((p) => (
            <div className="reference-row" key={p.id}>
              <Link to={`/prompt/${p.slug}`}>{p.title}</Link>
              <Reference entry={p} />
            </div>
          ))}
        </section>
      )}
      {deleting && (
        <Modal title="Delete draft?" onClose={() => setDeleting("")}>
          <p>
            The saved prompt and uploaded images will be removed from this
            device.
          </p>
          <button
            className="button danger"
            onClick={() =>
              run(async () => {
                await saveDrafts([], [deleting]);
                setDeleting("");
                await refresh();
              })
            }
          >
            Delete draft
          </button>
        </Modal>
      )}
    </>
  );
}
