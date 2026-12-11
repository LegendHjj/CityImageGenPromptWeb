import { writeFileSync } from "node:fs";
const base = process.env.VITE_BASE_PATH || "/";
writeFileSync(
  "dist/404.html",
  `<!doctype html><meta charset="utf-8"><title>Opening Prompt Atlas</title><script>sessionStorage.setItem('atlas-redirect',location.pathname+location.search+location.hash);location.replace(${JSON.stringify(base)});</script><p>Opening Prompt Atlas…</p>`,
);
