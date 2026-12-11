import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Plus,
  ArrowUpRight,
  Pencil,
  Trash2,
  FolderOpen,
  ArrowLeft,
} from "lucide-react";
import { useStore } from "../app/Store";
import { Gallery, statuses, statusIcons } from "./Gallery";
import { Image } from "../components/Images";
import { Empty, Modal } from "../components/Controls";
import type { Collection } from "../lib/storage";
export default function Collections() {
  const { personal, entries, update } = useStore();
  const { id } = useParams();
  const [editing, setEditing] = useState<Collection | true | null>(null);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<Collection | null>(null);
  const collection = personal.collections.find((c) => c.id === id);
  if (id)
    return collection ? (
      <>
        <Link className="back-link" to="/collections">
          <ArrowLeft size={16} /> Back to collections
        </Link>
        <Gallery
          subset={entries.filter((p) => collection.promptIds.includes(p.id))}
          title={collection.name}
          description="Browse the prompts you’ve saved together."
        />
      </>
    ) : (
      <Empty title="Collection not found">
        <Link to="/collections">All collections</Link>
      </Empty>
    );
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">Personal archive</span>
          <h1>Collections</h1>
          <p>Group prompts by project, or pick up a style you saved earlier.</p>
        </div>
        <button
          className="button primary"
          onClick={() => {
            setName("");
            setEditing(true);
          }}
        >
          <Plus size={16} />
          New collection
        </button>
      </div>
      <div className="smart-collections">
        {statuses.slice(1).map(([key, label]) => {
          const Icon = statusIcons[key];
          const count = entries.filter(
            (p) =>
              key !== "all" &&
              personal.items[p.id]?.[key === "recent" ? "viewedAt" : key],
          ).length;
          return (
            <Link key={key} to={`/?status=${key}`}>
              <span className="smart-icon">
                <Icon size={20} />
              </span>
              <span>
                {label}
                <small>
                  {count} {count === 1 ? "prompt" : "prompts"}
                </small>
              </span>
              <ArrowUpRight size={16} />
            </Link>
          );
        })}
      </div>
      <h2 className="section-title">
        Your collections{" "}
        <span className="muted">{personal.collections.length}</span>
      </h2>
      {personal.collections.length ? (
        <div className="collections-grid">
          {personal.collections.map((c) => {
            const p = entries.find((e) => c.promptIds.includes(e.id));
            return (
              <article className="collection-card" key={c.id}>
                <Link to={`/collections/${c.id}`} aria-label={c.name}>
                  {p?.afterImage ? (
                    <Image src={p.afterImage} alt="" />
                  ) : (
                    <div className="collection-placeholder">
                      <FolderOpen size={30} />
                    </div>
                  )}
                  <h3>{c.name}</h3>
                </Link>
                <div className="section-top">
                  <span className="muted">{c.promptIds.length} prompts</span>
                  <div className="button-row">
                    <button
                      className="icon-button"
                      aria-label={`Rename ${c.name}`}
                      onClick={() => {
                        setName(c.name);
                        setEditing(c);
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => setDeleting(c)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty title="Start a collection">
          <p>
            Keep your favorite prompts, styles, or future projects together.
          </p>
          <button
            className="button"
            onClick={() => {
              setName("");
              setEditing(true);
            }}
          >
            Create your first collection
          </button>
        </Empty>
      )}
      {editing && (
        <Modal
          title={editing === true ? "New collection" : "Rename collection"}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              update((p) => ({
                ...p,
                collections:
                  editing === true
                    ? [
                        ...p.collections,
                        {
                          id: crypto.randomUUID(),
                          name: name.trim(),
                          promptIds: [],
                        },
                      ]
                    : p.collections.map((c) =>
                        c.id === editing.id ? { ...c, name: name.trim() } : c,
                      ),
              }));
              setEditing(null);
            }}
          >
            <label>
              Collection name
              <input
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button className="button primary">Save collection</button>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete collection?" onClose={() => setDeleting(null)}>
          <p>
            Delete “{deleting.name}”? Your prompts and favorites will remain.
          </p>
          <button
            className="button danger"
            onClick={() => {
              update((p) => ({
                ...p,
                collections: p.collections.filter((c) => c.id !== deleting.id),
              }));
              setDeleting(null);
            }}
          >
            Delete collection
          </button>
        </Modal>
      )}
    </>
  );
}
