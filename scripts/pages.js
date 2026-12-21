import { mkdir, writeFile } from "node:fs/promises";
import { build } from "vite";

// Pages serves main at its root. Keep one copy of the artwork and audio.
const { output } = await build({
  build: {
    write: false,
    rollupOptions: {
      output: {
        entryFileNames: "assets/concert.js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
await mkdir("public/assets", { recursive: true });
for (const file of output) {
  if (file.fileName === "index.html") {
    const html = file.source.replace("<head>", '<head>\n    <base href="./public/" />');
    await writeFile("index.html", html);
  } else {
    await writeFile("public/" + file.fileName, file.type === "chunk" ? file.code : file.source);
  }
}
