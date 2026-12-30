// Fills www/, the copy of the site that goes inside the APK and into its self-updates.
// Same files as the website; the only differences: fonts are bundled, and js/build.js says which build this is.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const build = Number(execSync("git rev-list --count HEAD").toString().trim());
rmSync("www", { recursive: true, force: true });
mkdirSync("www/fonts", { recursive: true });
for (const f of ["index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "js", "fonts/pixel-open-c.woff2"])
  cpSync(f, `www/${f}`, { recursive: true });

const fonts = { "pixelify-sans": ["Pixelify Sans", [700]], figtree: ["Figtree", [400, 500, 600, 700]], "jetbrains-mono": ["JetBrains Mono", [400, 600]] };
let css = "";
for (const [name, [family, weights]] of Object.entries(fonts)) for (const w of weights) {
  const file = `${name}-latin-${w}-normal.woff2`;
  cpSync(`node_modules/@fontsource/${name}/files/${file}`, `www/fonts/${file}`);
  css += `@font-face { font-family: '${family}'; font-weight: ${w}; font-display: swap; src: url(${file}) format('woff2'); }\n`;
}
writeFileSync("www/fonts/local.css", css);
writeFileSync("www/js/build.js", `window.APP_BUILD = ${build};\n`);

let html = readFileSync("index.html", "utf8");
const google = /<link rel="preconnect"[^>]*>\s*<link rel="preconnect"[^>]*>\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/;
const first = '<script src="js/github.js"></script>';
if (!google.test(html) || !html.includes(first)) throw new Error("index.html changed: update scripts/build-web.mjs");
html = html.replace(google, '<link rel="stylesheet" href="fonts/local.css">').replace(first, `<script src="js/build.js"></script>\n${first}`);
writeFileSync("www/index.html", html);
console.log(`www/ ready (build ${build})`);
