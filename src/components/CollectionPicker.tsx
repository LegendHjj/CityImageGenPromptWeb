import { useState } from "react";
import { FolderPlus, Plus } from "lucide-react";
import { useStore } from "../app/Store";
import { toggleCollection } from "../lib/storage";
import { Modal } from "./Controls";
export function CollectionPicker({
  promptId,
  compact = false,
}: {
  promptId: string;
  compact?: boolean;
}) {
  const { personal, update } = useStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  return (
    <>
      <button
        type="button"
        className={compact ? "icon-button" : "button"}
        aria-label="Add to collection"
        title="Add to collection"
        onClick={() => setOpen(true)}
      >
        <FolderPlus size={16} />
        {!compact && "Add to collection"}
      </button>
      {open && (
        <Modal title="Add to collection" onClose={() => setOpen(false)}>
          <p className="muted">
            Organize this prompt in your personal collections.
          </p>
          <div className="collection-options">
            {personal.collections.map((c) => (
              <label key={c.id}>
                <input
                  type="checkbox"
                  checked={c.promptIds.includes(promptId)}
                  onChange={() =>
                    update((p) => toggleCollection(p, c.id, promptId))
                  }
                />
                {c.name}
              </label>
            ))}
          </div>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              update((p) => ({
                ...p,
                collections: [
                  ...p.collections,
                  {
                    id: crypto.randomUUID(),
                    name: name.trim(),
                    promptIds: [promptId],
                  },
                ],
              }));
              setName("");
            }}
          >
            <input
              aria-label="New collection name"
              placeholder="New collection name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <button className="button primary">
              <Plus size={16} />
              Create
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
