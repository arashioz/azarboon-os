#!/usr/bin/env node
/**
 * از assets/images/logo.png آیکون‌های PWA را می‌سازد.
 * بعد از عوض کردن لوگو: npm run pwa:icons --prefix mobile
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "assets/images/logo.png");
const pub = path.join(root, "public");

if (!fs.existsSync(src)) {
  console.error("logo not found:", src);
  process.exit(1);
}

function sips(args) {
  const r = spawnSync("sips", args, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

for (const [w, out] of [
  [180, "apple-touch-icon.png"],
  [180, "icon-180.png"],
  [192, "icon-192.png"],
  [512, "icon-512.png"],
  [32, "favicon.png"],
]) {
  sips(["-z", String(w), String(w), src, "--out", path.join(pub, out)]);
}

const inner = path.join(pub, ".icon-inner-temp.png");
sips(["-z", "410", "410", src, "--out", inner]);
sips([
  "--padToHeightWidth",
  "512",
  "512",
  "--padColor",
  "F7F2E8",
  inner,
  "--out",
  path.join(pub, "icon-512-maskable.png"),
]);
fs.unlinkSync(inner);
fs.copyFileSync(path.join(pub, "icon-512.png"), path.join(pub, "logo.png"));

console.log("✓ PWA icons synced from logo.png → public/");