// Next.js 14.2.35 reads a font file's type from the end of its URL. Google Fonts
// sometimes returns extensionless /l/font?kit= URLs, and the build then crashes
// in next/font. The same fix shipped in Next.js 16.4.3: take the type from the
// URL when it has one, otherwise from the CSS format() hint, otherwise woff2.
// No-op when this Next version is already patched or no longer has the bug.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "node_modules", "next", "dist", "compiled", "@next", "font", "dist", "google");
const finder = path.join(root, "find-font-files-in-css.js");
const loader = path.join(root, "loader.js");

const FINDER_FROM = `                // Found the font file in the @font-face declaration.
                fontFiles.push({
                    googleFontFileUrl,
                    preloadFontFile: !!(subsetsToPreload === null || subsetsToPreload === void 0 ? void 0 : subsetsToPreload.includes(currentSubset)),
                });`;

const FINDER_TO = `                // Google can return extensionless /l/font?kit= URLs. Prefer the
                // pathname extension, then the CSS format() hint, then woff2.
                const pathname = googleFontFileUrl.split(/[?#]/, 1)[0];
                const format = (/format\\(['"](.+?)['"]\\)/.exec(line) || [])[1];
                const formatToExtension = { woff: "woff", woff2: "woff2", truetype: "ttf", opentype: "otf", "embedded-opentype": "eot" };
                const ext = ((/\\.(woff|woff2|eot|ttf|otf)$/.exec(pathname) || [])[1]) || formatToExtension[format] || "woff2";
                fontFiles.push({
                    googleFontFileUrl,
                    preloadFontFile: !!(subsetsToPreload === null || subsetsToPreload === void 0 ? void 0 : subsetsToPreload.includes(currentSubset)),
                    ext,
                });`;

function patch(file, from, to, already) {
  const source = fs.readFileSync(file, "utf8");
  if (source.includes(already)) return "already patched";
  if (!source.includes(from)) return "pattern not found; left unchanged";
  fs.writeFileSync(file, source.replace(from, to));
  return "patched";
}

if (!fs.existsSync(finder) || !fs.existsSync(loader)) {
  console.log("next/font google loader not present; skipping font URL patch");
  process.exit(0);
}

const finderResult = patch(finder, FINDER_FROM, FINDER_TO, "formatToExtension");
const loaderResult = patch(
  loader,
  "fontFiles.map(async ({ googleFontFileUrl, preloadFontFile }) => {",
  "fontFiles.map(async ({ googleFontFileUrl, preloadFontFile, ext }) => {",
  "fontFiles.map(async ({ googleFontFileUrl, preloadFontFile, ext }) => {"
);
let loaderExt = "already patched";
const loaderSource = fs.readFileSync(loader, "utf8");
const extLine = "const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];";
if (loaderSource.includes(extLine)) {
  fs.writeFileSync(loader, loaderSource.replace(extLine, ""));
  loaderExt = "patched";
}

console.log(`next/font URL patch: finder ${finderResult}; loader args ${loaderResult}; loader extension ${loaderExt}`);
