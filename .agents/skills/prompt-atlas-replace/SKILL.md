---
name: prompt-atlas-replace
description: Replace a named entry in the Prompt Atlas image prompt library with a supplied prompt, English and Chinese versions, and matched camera-photo and generated-poster examples.
---

# Replace a Prompt Atlas entry

Use the Prompt Atlas folder named by the user or open in the workspace. In a blank chat, the resolved path of this skill may point to `.agents/skills/prompt-atlas-replace/` inside the project. Check that project's `src/data/prompts.json` and workflow guide before using it. Ask for the folder if the project is still unclear.

Read `AGENTS.md` and `docs/PROMPT_REPLACEMENT_WORKFLOW.md` from the project root before editing. The user's current request sets the target, inputs and any changes to the defaults below.

1. Match the existing title or slug to one library entry. Take the new prompt from the message or the text attachment the user identifies. If either input is unclear, ask for the missing detail. Preserve the supplied wording and formatting, and translate it into the other language for the English and Simplified Chinese versions.
2. Treat finished poster examples as style references. Use the original photos the user supplies for processing. When sourcing the photos yourself, default to three genuine camera photographs with documented photographers, reuse terms and source pages. Save the photographs as the Before images and record their credits.
3. Generate and visually inspect one separate After image for each Before photo. Keep scene-specific directions in the individual generation request. Save the selected results and their matched originals under `public/images/prompts/`.
4. Replace the existing record in `src/data/prompts.json`, preserving its `id` and `createdAt`. Follow the project guide for the image-pair fields, metadata and preview styling.
5. Run `npm test` and `npm run build`. Verify that the detail page cycles through every pair and displays both prompt languages on desktop and mobile. Give the user the detail-page link and photo credits, and identify anything still unverified.
