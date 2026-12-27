import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { galleryPreviews } from "./scripts/galleryPreviews";
export default defineConfig({
  plugins: [react(), galleryPreviews()],
  base: process.env.VITE_BASE_PATH || "/",
  build: {
    rollupOptions: {
      output: { manualChunks: { prompts: ["./src/data/prompts.json"] } },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
