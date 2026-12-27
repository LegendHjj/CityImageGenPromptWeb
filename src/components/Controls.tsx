import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Copy, X, ExternalLink, FolderOpen } from "lucide-react";
import { referenceSchema, type Language, type PromptEntry } from "../lib/core";
export function CopyButton({
  text,
  label = "Copy prompt",
  icon: Icon = Copy,
  shortLabel,
  compact = false,
  shortcut = false,
}: {
  text: string;
  label?: string;
  icon?: typeof Copy;
  shortLabel?: string;
  compact?: boolean;
  shortcut?: boolean;
}) {
  const [state, setState] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(text);
      setState("Copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState(""), 1800);
    } catch {
      setState("Copy blocked. Select the text and copy manually.");
    }
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!shortcut) return;
    const key = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === "c" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable],dialog")
        )
      ) {
        e.preventDefault();
        void copy();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [text, shortcut]);
  return (
    <span className="copy-wrap">
      <button
        type="button"
        className={compact ? "icon-button" : "button"}
        onClick={copy}
        disabled={!text}
        title={label}
        aria-label={state === "Copied" ? "Copied" : label}
      >
        {state === "Copied" ? <Check size={18} /> : <Icon size={18} />}
        <span className={compact ? "sr-only" : ""}>
          {state === "Copied" ? "Copied" : (shortLabel ?? label)}
        </span>
      </button>
      <span
        role="status"
        className={state.startsWith("Copy blocked") ? "error" : "sr-only"}
      >
        {state}
      </span>
    </span>
  );
}
export function LanguageToggle({
  value,
  onChange,
  languages,
}: {
  value: Language;
  onChange: (l: Language) => void;
  languages: Language[];
}) {
  return (
    <div className="segmented" aria-label="Prompt language">
      {(["en", "zh"] as const).map((l) => (
        <button
          type="button"
          key={l}
          disabled={!languages.includes(l)}
          aria-pressed={value === l}
          onClick={() => onChange(l)}
        >
          {l === "en" ? "English" : "中文"}
        </button>
      ))}
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    el?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = previous;
      opener?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "modal wide" : "modal"}
      onCancel={onClose}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const focusable = [
          ...e.currentTarget.querySelectorAll<HTMLElement>(
            "button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], summary",
          ),
        ].filter((el) => el.getClientRects().length);
        if (!focusable.length) return;
        if (e.shiftKey && document.activeElement === focusable[0]) {
          e.preventDefault();
          focusable.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === focusable.at(-1)) {
          e.preventDefault();
          focusable[0].focus();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      aria-labelledby={titleId}
    >
      <div className="modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Reference({ entry }: { entry: PromptEntry }) {
  const parsed = referenceSchema.safeParse(entry.reference);
  if (!parsed.success) return null;
  const reference = parsed.data;
  const account = reference.author?.trim().replace(/^@+/, "");
  return (
    <section className="aside-section prompt-reference">
      <h3>Reference</h3>
      {account && <p>Shared by @{account}</p>}
      <a className="reference-link" href={reference.url} target="_blank" rel="noopener noreferrer">
        {reference.platform === "Threads" ? "View thread" : "View reference"}
        <ExternalLink size={14} />
      </a>
      {reference.notes?.trim() && <p>{reference.notes}</p>}
    </section>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <FolderOpen aria-hidden="true" size={28} />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
