import { build } from "esbuild";
import fs from "node:fs";

const result = await build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  minify: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
const bundle = result.outputFiles[0].text;

// Also emit a JavaScript module imported by the Vercel function. This makes
// the frontend available even when Vercel does not include generated static files.
fs.writeFileSync("public/app.js", bundle);
fs.writeFileSync(
  "src/frontend-bundle.js",
  "export default " + JSON.stringify(bundle) + ";\n",
);
