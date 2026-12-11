import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "../app/Store";
import { PromptCard } from "./PromptCard";
import { BeforeAfter } from "./Images";
import { CopyButton, LanguageToggle, Reference } from "./Controls";
import { Gallery } from "../pages/Gallery";
import { PromptContent } from "../pages/Detail";
import Manager from "../pages/Manager";
import { promptSchema } from "../lib/core";
import data from "../data/prompts.json";
const entry = promptSchema.parse(data[0]);
function wrap(child: React.ReactNode) {
  return render(
    <MemoryRouter>
      <Provider>{child}</Provider>
    </MemoryRouter>,
  );
}
beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
it("card opens via link while favorite is a separate persistent action", () => {
  wrap(<PromptCard entry={entry} />);
  expect(
    screen.getByRole("link", { name: `View ${entry.title}` }),
  ).toHaveAttribute("href", `/prompt/${entry.slug}`);
  fireEvent.click(screen.getByRole("button", { name: "Favorite" }));
  expect(screen.getByRole("button", { name: "Favorite" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(localStorage.getItem("prompt-atlas:personal:v1")).toContain(
    '"favorite":true',
  );
});
it("moves matched image pairs together on cards and in the detail viewer", () => {
  const multi = {
    ...entry,
    imagePairs: [
      {
        beforeImage: "/images/second-before.webp",
        afterImage: "/images/second-after.webp",
      },
    ],
  };
  const card = wrap(<PromptCard entry={multi} />);
  fireEvent.click(screen.getByRole("button", { name: `Next example for ${entry.title}` }));
  expect(card.container.querySelector('img[alt$="original reference"]')).toHaveAttribute(
    "src",
    "/images/second-before.webp",
  );
  expect(card.container.querySelector('img[alt$="style result"]')).toHaveAttribute(
    "src",
    "/images/second-after.webp",
  );
  card.unmount();
  wrap(<BeforeAfter entry={multi} />);
  fireEvent.click(screen.getByRole("button", { name: "Next example" }));
  expect(screen.getByText("Example 2 of 2")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Comparison slider" }));
  expect(screen.getByRole("img", { name: `${entry.title} after, example 2` })).toHaveAttribute(
    "src",
    "/images/second-after.webp",
  );
});
it("copies exact text and gives immediate confirmation", async () => {
  render(<CopyButton text={" exact\n\ntext "} />);
  fireEvent.click(screen.getByRole("button"));
  await screen.findByRole("button", { name: "Copied" });
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(" exact\n\ntext ");
});
it("shows clipboard failure without claiming success", async () => {
  vi.mocked(navigator.clipboard.writeText).mockRejectedValue(
    new Error("denied"),
  );
  render(<CopyButton text="a" />);
  fireEvent.click(screen.getByRole("button"));
  await screen.findByText("Copy blocked. Select the text and copy manually.");
  expect(
    screen.queryByRole("button", { name: "Copied" }),
  ).not.toBeInTheDocument();
});
it("language toggle disables unavailable translation", () => {
  const change = vi.fn();
  render(<LanguageToggle value="en" languages={["en"]} onChange={change} />);
  expect(screen.getByRole("button", { name: "中文" })).toBeDisabled();
});
it("detail switches the exact global prompt language", () => {
  wrap(<PromptContent entry={entry} preview />);
  fireEvent.click(screen.getByRole("button", { name: "中文" }));
  expect(
    screen.getByText(
      (_, node) =>
        node?.tagName === "P" && node.textContent === entry.prompt.zh,
    ),
  ).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Reusable style prompt" })).not.toBeInTheDocument();
});
it("style and category filters combine without location controls", () => {
  wrap(<Gallery />);
  fireEvent.change(screen.getByRole("combobox", { name: "Styles" }), {
    target: { value: "Line displacement" },
  });
  expect(screen.getAllByTestId("prompt-card")).toHaveLength(1);
  expect(screen.queryByRole("combobox", { name: "Locations" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  expect(screen.queryByRole("combobox", { name: "Sources" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Categories" }), {
    target: { value: "Poster" },
  });
  expect(screen.getAllByTestId("prompt-card")).toHaveLength(1);
  fireEvent.change(screen.getByRole("combobox", { name: "Categories" }), {
    target: { value: "Illustration" },
  });
  expect(screen.queryAllByTestId("prompt-card")).toHaveLength(0);
});
it("detail copies only the canonical prompt even in legacy entries", async () => {
  const legacy = promptSchema.parse({
    ...entry,
    prompt: { en: " Canonical prompt.\n\nKeep this exact text. " },
    languages: ["en"],
    reusablePrompt: { en: "Obsolete duplicate prompt" },
    source: { platform: "Other", notes: "Legacy Wikimedia example credit" },
  });
  const view = wrap(<PromptContent entry={legacy} preview />);
  expect(view.container.querySelectorAll(".prompt-text")).toHaveLength(1);
  expect(screen.queryByText("Obsolete duplicate prompt")).not.toBeInTheDocument();
  expect(screen.queryByText("Legacy Wikimedia example credit")).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Source" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
  await screen.findByRole("button", { name: "Copied" });
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(" Canonical prompt.\n\nKeep this exact text. ");
});
it("shows an optional credited prompt reference rather than the example photo source", () => {
  wrap(<PromptContent entry={promptSchema.parse({
    ...entry,
    reference: { platform: "Threads", url: "https://www.threads.com/@maker/post/ABC", author: "maker", notes: "Original shared prompt." },
  })} preview />);
  expect(screen.getByRole("heading", { name: "Reference" })).toBeInTheDocument();
  expect(screen.getByText("Shared by @maker")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "View thread" })).toHaveAttribute("href", "https://www.threads.com/@maker/post/ABC");
  expect(screen.getByRole("link", { name: "View thread" })).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getByText("Original shared prompt.")).toBeInTheDocument();
});
it("does not show a reference placeholder when no valid reference exists", () => {
  wrap(<PromptContent entry={{ ...entry, reference: undefined }} preview />);
  expect(screen.queryByRole("heading", { name: "Reference" })).not.toBeInTheDocument();
  expect(screen.queryByText("No source")).not.toBeInTheDocument();
});
it("hides unsafe or incomplete reference edits in previews", () => {
  const view = render(<Reference entry={{ ...entry, reference: { platform: "Threads", url: "javascript:alert(1)", author: "@maker" } }} />);
  expect(view.container).toBeEmptyDOMElement();
  view.rerender(<Reference entry={{ ...entry, reference: { platform: "Threads", url: "" } }} />);
  expect(view.container).toBeEmptyDOMElement();
});
it("manager offers one bilingual prompt editor and optional reference fields", async () => {
  wrap(<Manager />);
  expect(await screen.findByLabelText("English prompt")).toBeInTheDocument();
  expect(screen.getByLabelText("Chinese prompt")).toBeInTheDocument();
  expect(document.querySelectorAll("#prompt textarea")).toHaveLength(2);
  expect(screen.getByLabelText("Reference URL")).toBeInTheDocument();
  expect(screen.getByLabelText("Reference account")).toBeInTheDocument();
  expect(screen.queryByLabelText("Source notes")).not.toBeInTheDocument();
});
it("manager reports missing publishing fields", async () => {
  wrap(<Manager />);
  await screen.findByRole("button", { name: "Export for Codex" });
  fireEvent.click(screen.getByRole("button", { name: "Export for Codex" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Title is required"),
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "After image is required",
  );
});
