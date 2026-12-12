import { readFileSync } from "node:fs";
import { characterAssetPath } from "./src/characterAssetPath.ts";
import { defineConfig, type PreviewServer, type ViteDevServer } from "vite";
import dataset from "./data/characters.json" with { type: "json" };
import recordingSources from "./public/pronunciation-sources.json" with { type: "json" };

// Keep the licensed source together, but serve only the characters in the open word.
const guides = new Map(Object.entries(dataset.characters).map(([character, guide]) => [
  characterAssetPath(character),
  JSON.stringify({ ...guide, notice: dataset.notice }),
]));

// Match the directory redirect used by static hosting before Vite's SPA fallback.
function serveRevision(server: ViteDevServer | PreviewServer) {
  server.middlewares.use((request, response, next) => {
    const [path, query] = (request.url ?? "").split(/\?(.*)/s);
    if (path !== server.config.base + "revision") return next();
    response.writeHead(302, { Location: "revision/" + (query ? "?" + query : "") });
    response.end();
  });
}

export default defineConfig({
  build: { rollupOptions: { input: ["index.html", "revision/index.html"] } },
  define: { __PRONUNCIATION_KEYS__: JSON.stringify(Object.keys(recordingSources)) },
  plugins: [{
    name: "revision-directory",
    configureServer: serveRevision,
    configurePreviewServer: serveRevision,
  }, {
    name: "study-assets",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split("?")[0];
        const source = pathname?.startsWith(server.config.base)
          ? guides.get(pathname.slice(server.config.base.length)) : undefined;
        if (!source) return next();
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(source);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "LICENSE.txt", source: readFileSync(new URL("./LICENSE", import.meta.url)) });
      for (const [fileName, source] of guides)
        this.emitFile({ type: "asset", fileName, source });
    },
  }],
});
