import { spawn } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  ensureDevHttpsCerts,
  getLanIpv4s,
} from "./ensure-dev-https-certs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function upsertEnvLine(filePath, key, value) {
  const line = `${key}=${value}`;
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  content = re.test(content)
    ? content.replace(re, line)
    : `${content.trimEnd()}${content.endsWith("\n") || !content ? "" : "\n"}${line}\n`;
  fs.writeFileSync(filePath, content);
}

function patchDevPublicUrls() {
  const ips = getLanIpv4s().filter((ip) => ip !== "127.0.0.1");
  if (!ips.length) return null;
  const origin = `https://${ips[0]}:3000`;
  upsertEnvLine(path.join(root, "backend", ".env"), "PUBLIC_APP_URL", origin);
  upsertEnvLine(
    path.join(root, "frontend", ".env.local"),
    "NEXT_PUBLIC_APP_ORIGIN",
    origin,
  );
  return origin;
}

function run(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
      ...opts,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${code}`));
    });
    child.on("error", reject);
  });
}

async function waitForMongo(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await run("docker", [
        "compose",
        "-p",
        "azarboon-os",
        "-f",
        "compose.local",
        "exec",
        "-T",
        "mongo",
        "mongosh",
        "--quiet",
        "-u",
        "azarboon",
        "-p",
        "azarboon_dev",
        "--authenticationDatabase",
        "admin",
        "--eval",
        "db.adminCommand('ping')",
      ]);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("MongoDB did not become ready in time");
}

console.log("\n🚀 azarboon OS — starting local dev stack\n");
console.log("→ Docker: MongoDB (compose.local)\n");

await run("docker", [
  "compose",
  "-p",
  "azarboon-os",
  "-f",
  "compose.local",
  "up",
  "-d",
]);
await waitForMongo();

console.log("\n→ Local: NestJS API + Next.js UI (HTTPS for phone camera)\n");

const { keyPath, certPath } = ensureDevHttpsCerts();

const patchedOrigin = patchDevPublicUrls();
if (patchedOrigin) {
  console.log(`\n   ✓ PUBLIC_APP_URL / NEXT_PUBLIC_APP_ORIGIN ← ${patchedOrigin}\n`);
}

for (const ip of getLanIpv4s()) {
  if (ip === "127.0.0.1") continue;
  console.log(
    `   📱 Phone (دوربین): https://${ip}:3000 — گواهی self-signed را بپذیرید`,
  );
  console.log(
    `      PUBLIC_APP_URL=https://${ip}:3000  (برای لینک داخل QR)`,
  );
}
console.log(
  "   💻 Desktop: https://localhost:3000 یا http://localhost:3000\n",
);

console.log("   API health: http://127.0.0.1:4000/api/health (must be up for login)\n");

const children = [
  spawn("npm", ["run", "start:dev", "--prefix", "backend"], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
  spawn(
    "npm",
    [
      "run",
      "dev",
      "--prefix",
      "frontend",
      "--",
      "--hostname",
      "0.0.0.0",
      "--experimental-https",
      "--experimental-https-key",
      keyPath,
      "--experimental-https-cert",
      certPath,
    ],
    {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  ),
];

const shutdown = () => {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}