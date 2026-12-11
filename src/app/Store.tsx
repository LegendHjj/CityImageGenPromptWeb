import { createContext, useContext, useState, type ReactNode } from "react";
import published from "../data/prompts.json";
import { validateEntries, type PromptEntry } from "../lib/core";
import { readPersonal, writePersonal, type Personal } from "../lib/storage";
const checked = validateEntries(published);
if (import.meta.env.DEV && checked.errors.length)
  console.error("Prompt data:", checked.errors);
type Store = {
  entries: PromptEntry[];
  personal: Personal;
  update: (fn: (p: Personal) => Personal) => boolean;
  notice: string;
  notify: (message: string) => void;
  dataErrors: string[];
};
const Context = createContext<Store | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [loaded] = useState(readPersonal);
  const [personal, setPersonal] = useState(loaded.data);
  const [notice, notify] = useState(loaded.error ?? "");
  const update = (fn: (p: Personal) => Personal) => {
    const next = fn(personal);
    try {
      writePersonal(next);
      setPersonal(next);
      return true;
    } catch {
      notify(
        "Changes could not be saved to this browser. Free some storage and try again.",
      );
      return false;
    }
  };
  return (
    <Context.Provider
      value={{
        entries: checked.entries,
        personal,
        update,
        notice,
        notify,
        dataErrors: checked.errors,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const v = useContext(Context);
  if (!v) throw new Error("Missing library provider");
  return v;
}
