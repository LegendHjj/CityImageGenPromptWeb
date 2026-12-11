# Prompt Atlas

A static, image-first library for AI image-generation prompts. Browse before/after pairs, compare styles, and copy bilingual prompts that apply to any supplied building or reference image. There is no account, backend, scraping service, or API key.

The published library lives in this repository. Some entries are demonstrations; newer entries pair sourced photographs with separately generated results. Example photo provenance is recorded beside the image assets. Optional prompt references credit the account that shared a matching prompt.

Open this project in a new Codex chat and use `$prompt-atlas-replace` with the existing entry title, your new prompt and any example images. The skill and the handoff travel with the project. See the [prompt replacement workflow](docs/PROMPT_REPLACEMENT_WORKFLOW.md).

## Run and check

Use Node.js 22 or later.

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vite prints the local URL. `npm run preview` serves the production build. If downloading Chromium is unavailable, use an installed Chrome:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm run test:e2e
```

On macOS/Linux: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. `E2E_BASE_URL` can point browser checks at another server. The tests use isolated browser contexts and do not alter your personal browser data.

## Architecture and routes

- React + Vite + strict TypeScript, React Router, Lucide and native CSS.
- Zod validates published entries individually; an invalid entry is skipped with a useful warning instead of taking down the gallery. Malformed JSON syntax is a build error.
- Pure search/filter/similarity functions live in `src/lib/core.ts`.
- Personal state lives in `src/app/Store.tsx` and `src/lib/storage.ts`.
- Shared card, image, clipboard and collection controls live in `src/components/`.
- Page modules live in `src/pages/` and load separately. JSZip loads with the maintenance tools.

| Route | Purpose |
| --- | --- |
| `/` | Gallery, URL search/filter state, favorites/status/history and density |
| `/prompt/:slug` | Shareable detail, comparison slider, languages, one canonical prompt and credited references |
| `/collections` | Smart collections and custom collection management |
| `/collections/:id` | A local custom collection |
| `/compare` | Two to four selected prompts; horizontal scrolling on mobile |
| `/tools/add` | Prompt Manager, uploads, live preview, drafts and Codex bundle |
| `/tools/library` | Draft management, backups, validated import and reference index |

## Three separate kinds of data

1. **Published library:** `src/data/prompts.json` plus `public/images/prompts/`. These are read-only in the browser and ship with the website.
2. **Personal metadata:** favorites, independent tried/want-to-try flags, ratings, recent history, selected prompt language, density, comparison IDs and custom collection IDs in localStorage (`prompt-atlas:personal:v1`). History retains the latest 50 viewed prompts. Collections reference stable prompt IDs, so keep IDs when editing published entries. Personal state is specific to the current browser and site origin; it does not sync across devices.
3. **Local drafts:** prompt content and uploaded image Blobs in IndexedDB (`prompt-atlas`, `drafts` store). Save Draft persists unfinished entries, including entries that are not yet valid for publication. Unsaved work is not a backup. Use Save Draft before navigating away.

Clearing browser/site data removes local state. Private browsing may not retain it. Back up before clearing data or switching devices. Storage errors are surfaced in the interface. If corrupted personal JSON is replaced, its raw content is retained at `prompt-atlas:personal:v1:recovery` for manual recovery.

**Saving a browser draft does not update GitHub or publish anything.** No credentials or tokens belong in this application.

## Add a prompt manually

1. Create `public/images/prompts/<slug>/`.
2. Add `before.webp` and `after.webp` (JPEG and PNG paths also work). For more examples, add matched files such as `before-2.webp` and `after-2.webp`.
3. Append a new object to `src/data/prompts.json`. Keep `id` and `slug` unique.
4. Run `npm test`, `npm run build` and `npm run test:e2e`.
5. Deploy the updated `dist/`.

Minimal bilingual entry:

```json
{
  "id": "delicate-watercolor-example",
  "slug": "delicate-watercolor-example",
  "title": "Delicate watercolor",
  "shortDescription": "Soft washes and textured paper.",
  "beforeImage": "/images/prompts/delicate-watercolor-example/before.webp",
  "afterImage": "/images/prompts/delicate-watercolor-example/after.webp",
  "imagePairs": [
    {
      "beforeImage": "/images/prompts/delicate-watercolor-example/before-2.webp",
      "afterImage": "/images/prompts/delicate-watercolor-example/after-2.webp"
    }
  ],
  "prompt": {
    "en": "Transform the subject in my supplied reference image into a delicate watercolor. Preserve its identity and composition.",
    "zh": "将我提供的参考图片中的主体转化为细腻水彩。保留其特征与构图。"
  },
  "category": "Architecture",
  "styles": ["Watercolor"],
  "tags": ["Watercolor", "水彩", "建筑"],
  "languages": ["en", "zh"],
  "createdAt": "2026-09-22"
}
```

`languages` must match non-empty `prompt.en` / `prompt.zh` fields. At least one language is required. Each entry has one canonical prompt with an English/Chinese toggle. `imagePairs`, `reference`, notes, `updatedAt`, `featured` and `sample` are optional. A reference is `{ "platform": "Threads", "url": "https://www.threads.com/@account/post/…", "author": "@account", "notes": "Optional concise context" }` and must point to a verified matching prompt post. It displays as Reference, Shared by @account and View thread. Omit it when no matching post is known. Example-photo source metadata is not shown in the interface. Legacy `reusablePrompt`, `templatePrompt`, `variables` and `source` fields remain readable in old JSON/backup imports, but publishing exports omit duplicate prompt fields and example-photo `source` metadata and always retain `prompt`. Each additional image pair needs both paths. Use `sample: false` or omit it for real content. Dates use `YYYY-MM-DD`. Prompt whitespace and paragraphs are preserved exactly. An empty/missing image path renders a neutral fallback; the publishing editor requires both images for every example in a complete bundle.

Filter choices come from the published data. Add a new category or style in an entry and it becomes available automatically. The editor suggests existing values and normalizes comma-separated tags/styles; it never rewrites prompt text.

## Add with Prompt Manager

1. Open `/tools/add`.
2. Enter a title, category and at least one prompt language. The title suggests a slug; you can override it.
3. Drop or choose Before and After images. Use **Add another example** for more matched pairs. JPEG, PNG and WebP are supported, up to 20 MB each; files over 8 MB get a size warning. Invalid/undecodable images are rejected. Original image bytes are preserved, with no silent format conversion.
4. Optionally add tags, notes, and a verified prompt reference link with the sharing account. Write the one bilingual prompt against the supplied reference image, without naming a particular place or building. **Create variant** in detail opens a fresh ID/slug with the original content.
5. Review the actual card and Full Detail Preview.
6. Choose **Save draft** to continue later. Use Library → Drafts to edit, preview, duplicate, delete or export a draft.
7. Choose **Export for Codex**, then give the downloaded ZIP to Codex.
8. Have Codex update the repository, verify it, and deploy the updated site.

To add examples to a published prompt, open its detail page and choose **Edit images**. The manager loads that prompt with its current images and saves changes as a local draft. Its ZIP tells Codex to replace the matching published entry while keeping its ID and slug.

### Export for Codex

The ZIP contains:

```text
prompt-entry.json
before.webp   # or .jpg/.png, matching the original bytes
after.webp    # or .jpg/.png
before-2.webp # when a second example is present
after-2.webp  # when a second example is present
README.md
```

The JSON contains final `/images/prompts/<slug>/...` paths for every pair. Additional examples use numbered filenames (`before-2`, `after-2`, and so on). The README names the destination folder, instructs appending the entry to `src/data/prompts.json`, requires duplicate confirmation, and lists validation/test/build steps. **Copy Codex instruction** produces the same handoff text with the entry included. The advanced JSON section allows viewing, copying and downloading validated JSON.

Remote image imports can preview normally but ZIP downloads depend on the remote server permitting browser access (CORS). If export cannot fetch a remote image, upload a local copy in the manager instead. All starter assets are local and avoid this issue.

## Backups, import and duplicates

Library → Import & export supports published JSON, personal metadata, collections, drafts and a full local backup. Draft/full backups embed uploaded images as data URLs so restoration can recover them. The published JSON export references the repository images; it does not bundle the published image folder. Keep your repository as the canonical published backup.

Import one PromptEntry object, an array, a personal metadata export, or a versioned Prompt Atlas backup. Validation reports valid entries, errors and duplicate warnings before changes. Only valid imported entries can be saved/exported. Imports become local drafts, never automatic repository edits.

Duplicate policy:

- **Skip:** leave the existing entry alone.
- **Create a copy:** generate a fresh ID and unique suffixed slug.
- **Replace matching local drafts:** explicitly replace matching local drafts. Published JSON still requires repository publishing.

If a replacement conflicts with an already published entry, the browser refuses it. Choose **Create a copy** or update the repository with Codex after reviewing the conflicting entry.

Restoring a backup explicitly replaces the personal metadata or collections included in it. Draft conflicts follow the selected policy. Export first if you need to preserve the current state. Image backups can be large; the file picker accepts backups up to 100 MB. For larger libraries, export/import smaller batches of draft entries.

## Prompts, references and copying

The prompt is the exact saved text. English/Chinese controls switch its language; missing translations fall back to an available language. Detail, comparison and editor views expose this same canonical prompt. No separate reusable or adapted prompt is shown.

Prompt references are optional and separate from example photograph provenance. A valid matching post appears with its account credit; entries without one show no reference placeholder. Library → References lists only entries with valid references. Preserve example photo credits in asset-side records such as `photo-sources.json`.

Clipboard access requires HTTPS or localhost and browser permission. A failed copy reports a useful error and leaves prompt text selectable. Successful copies show “Copied” for 1.8 seconds.

Keyboard: Ctrl/Cmd+K focuses search. C copies the current prompt in detail unless typing or inside a dialog. Native dialogs trap focus and close with Escape. Gallery and detail example arrows move the before/after pair together. The comparison slider supports arrow keys, mouse and touch. Selected personal controls expose pressed states.

## Static deployment

### Cloudflare Pages / hosts with SPA fallback

Build command: `npm run build`. Output: `dist`. Node: 22. `public/_redirects` becomes `dist/_redirects` and sends deep links to `index.html`. Use the root base `/` unless hosting under a subdirectory. No Cloudflare database or server worker is required.

### GitHub Pages

The included `.github/workflows/deploy.yml` runs tests, builds and deploys on manual dispatch. In repository Settings → Pages, select **GitHub Actions**, then run the workflow. It sets the repository subpath automatically. For a user/organization Pages repository named `<owner>.github.io`, it uses `/`.

Manual project-path build:

```powershell
$env:VITE_BASE_PATH = '/CityImageGenPromptWeb/'
npm run build
```

On macOS/Linux: `VITE_BASE_PATH=/CityImageGenPromptWeb/ npm run build`.

Vite asset URLs, router links and prompt image paths honor this base. The build creates `404.html`; on a GitHub Pages deep-link refresh it saves the original path/query/hash in sessionStorage, redirects to the app base and restores the route before React mounts. This is a client-side fallback and the initial missing-page response remains a 404, as is normal for this approach. On hosts supporting rewrites, prefer a true SPA rewrite.

## Verification and maintenance

Vitest/Testing Library cover schema validation, image-pair completeness, slug creation, English/Chinese search, filtering, similarity, language fallback, literal interpolation, local statuses/collections, duplicate policies, JSON/backup formats and principal component interactions.

Playwright covers search, detail, collections, comparison, draft editing, matched extra examples, export/import, keyboard/focus behavior, image errors, drag/drop, backup restoration, density, recent history, credited reference links, mobile comparison and overflow checks at 1920, 1440, 1280, 1024, 768, 430 and 390 pixels. Export tests open the actual ZIP and inspect its JSON, image bytes and instructions.

Keep IDs stable when editing entries, use unique slugs for new prompts, and run checks before publishing. Add a backend only if cross-device editing or direct publishing becomes necessary; none is needed for the current workflow.
