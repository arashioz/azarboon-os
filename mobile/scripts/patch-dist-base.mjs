import fs from "node:fs";
import path from "node:path";

const raw = (process.env.EXPO_PUBLIC_BASE_PATH || "/m").trim();
const base =
  raw === "/" ? "" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
const distDir = path.resolve(process.argv[2] || "dist");
const manifestPath = path.join(distDir, "manifest.json");

if (!fs.existsSync(manifestPath)) {
  console.warn("patch-dist-base: manifest.json not found, skip");
  process.exit(0);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const prefix = base || "";
manifest.id = prefix || "/";
manifest.start_url = `${prefix}/`;
manifest.scope = `${prefix}/`;
if (Array.isArray(manifest.icons)) {
  manifest.icons = manifest.icons.map((icon) => {
    const src = String(icon.src ?? "");
    if (!src.startsWith("/")) return icon;
    if (prefix && src.startsWith(`${prefix}/`)) return icon;
    return { ...icon, src: `${prefix}${src}` };
  });
}
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`patch-dist-base: manifest scoped to ${prefix || "/"}`);