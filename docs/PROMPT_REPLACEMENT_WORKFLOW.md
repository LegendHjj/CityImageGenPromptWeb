# Replacing a prompt and making examples

Open this project in a fresh Codex chat and invoke `$prompt-atlas-replace` with the existing entry title, the new prompt and any images.

> $prompt-atlas-replace Replace "[current library title]" with "[paste the new prompt here]". The attached images are style examples.

Read the latest user request first. Its title, source-image instructions, number of examples, language requests, and other constraints take priority over the defaults below. If the user names two different entries to replace, use the clearest final instruction or clarify while doing independent preparation.

## Default result

- Replace the named **published** entry in the library. Keep its existing stable `id`; update its slug, title, description, prompts, style metadata, and images. Do not append a duplicate entry.
- Save the supplied prompt in `prompt.en` or `prompt.zh` with its wording and paragraph breaks intact. Provide a faithful translation in the other language when the user asks for the same process or a bilingual set. Do not insert scene-specific sample details into the reusable library prompt.
- Make **three independent before/after pairs** unless the user requests a different count. Use attached finished posters as visual references and user-designated originals as source photos. Use a text attachment as the new prompt when the user identifies it as such.
- For before images, use the user's supplied original photographs when provided. Otherwise, find genuine camera photographs online. The user's standing preference is **no AI-generated before images**. Verify each source page's photographer, license, and camera/photo provenance; prefer clearly reusable sources such as CC0 Wikimedia Commons files. Save the actual photo bytes in the project and record source URLs and credits. Do not present generated or uncertain images as camera photographs.
- Use image generation to create **one after poster per before photo** with the exact shared prompt plus brief scene-specific guidance. Treat attached result images only as style references. Inspect every generated result for subject recognition, requested layout, text, and unwanted copied watermarks. Be honest about image-generation limits; do not claim pixel-perfect preservation if the result differs from the original photo.

## Where to edit

1. Find the named entry in `src/data/prompts.json` by title or slug. Read `src/lib/core.ts` for the current `PromptEntry` schema. Keep `id` and `createdAt`; update `updatedAt` to the current date.
2. Create `public/images/prompts/<new-slug>/`. Put the real photos and the generated after images there. The entry's `beforeImage` and `afterImage` form pair 1; `imagePairs` holds pairs 2 and 3. Paths in JSON start with `/images/prompts/...`.
3. Set `prompt: { en, zh }` and `languages: ["en", "zh"]` when both versions exist. This is the only usable prompt: do not add `reusablePrompt`, `templatePrompt` or `variables`. Remove those legacy fields when replacing an entry; keep every supplied instruction in `prompt.en` / `prompt.zh`.
4. Update `category`, `styles`, `tags`, and `shortDescription` to describe the new entry. Record each example photo's URL, photographer and license in an asset-side provenance file such as `photo-sources.json`; state there that the after images were generated. Legacy `source` metadata remains readable for older backups but is not displayed. Use optional `reference: { platform: "Threads", url: "https://www.threads.com/@account/post/…", author: "@account", notes: "Optional concise context" }` only for a verified post sharing this prompt. Match the post to the prompt and credit its account. Omit `reference` if no matching post is verified; never substitute a photo source or invented credit. Keep public `notes` concise and useful for applying the prompt. Remove outdated sample wording and set `sample: false` for the finished entry.
5. The gallery normally crops image previews. For tall split posters, add the new asset-folder selector to the `object-fit: contain` rule in `src/styles.css`, so both halves remain visible.
6. Adjust a test only if it was tied to the replaced entry's old title, category, style, or slug. Do not change unrelated entries or tests.

## Check before finishing

Run `npm test` and `npm run build` from the project root. Run `npm run test:e2e` when the browser environment is available, or check the detail page directly. Confirm that all matched before/after files load, the example arrows show every pair, English and Chinese display the saved text, and the layout works on mobile. Report the new entry link, photo sources, and any material image-generation limitation.

To continue on another computer, copy or sync the project, including the hidden `.agents/skills/prompt-atlas-replace/` folder, this guide, `AGENTS.md`, the prompt data and the images. Open the copied project in Codex and attach the new prompt and examples in the new chat. Browser drafts, favorites and language preferences are stored on each device. Use `npm ci` to reinstall dependencies and `npm run build` to recreate the site.
