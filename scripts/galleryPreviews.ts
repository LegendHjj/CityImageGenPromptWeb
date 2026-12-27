import { join, relative, sep } from "node:path";
import { readdir, stat } from "node:fs/promises";
import sharp from "sharp";
import type { Plugin } from "vite";
import published from "../src/data/prompts.json";

// The library keeps full-resolution originals for the reader and draft exports.
// Encode small, uncropped versions only for gallery cards. Never write to public/.
export function galleryPreviews(): Plugin {
  const encode = (file: string) =>
    sharp(file)
      .rotate()
      .resize(840, 840, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();

  let publicDir: string;
  async function assets() {
    const root = join(publicDir, "images", "prompts");
    const files = await readdir(root, { recursive: true, withFileTypes: true });
    const sources = new Set(
      published.flatMap((entry) =>
        [entry, ...(entry.imagePairs ?? [])].flatMap((pair) => [
          pair.beforeImage,
          pair.afterImage,
        ]),
      ),
    );
    const previews = new Map<string, string>();
    for (const file of files) {
      if (!file.isFile() || !/\.(png|jpe?g|webp)$/i.test(file.name)) continue;
      const original = join(file.parentPath, file.name);
      const path = relative(publicDir, original).split(sep).join("/");
      if (sources.has("/" + path))
        previews.set(path + ".preview.webp", original);
    }
    return previews;
  }

  return {
    name: "gallery-previews",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    async configureServer(server) {
      const previews = await assets();
      const cache = new Map<
        string,
        { mtime: number; bytes: Promise<Buffer> }
      >();
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        const file = previews.get(path.slice(server.config.base.length));
        if (!file) return next();
        try {
          const { mtimeMs } = await stat(file);
          let cached = cache.get(file);
          if (!cached || cached.mtime !== mtimeMs) {
            cached = { mtime: mtimeMs, bytes: encode(file) };
            cache.set(file, cached);
          }
          const bytes = await cached.bytes;
          res.setHeader("Content-Type", "image/webp");
          res.setHeader("Cache-Control", "no-cache");
          res.end(bytes);
        } catch {
          cache.delete(file);
          next();
        }
      });
    },
    async generateBundle() {
      const files = [...(await assets())];
      // Bound concurrent decodes of large camera images.
      for (let i = 0; i < files.length; i += 3) {
        await Promise.all(
          files.slice(i, i + 3).map(async ([fileName, file]) => {
            this.emitFile({
              type: "asset",
              fileName,
              source: await encode(file),
            });
          }),
        );
      }
    },
  };
}
