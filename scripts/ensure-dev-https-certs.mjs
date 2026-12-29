import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const certsDir = path.join(root, "frontend", ".certs");
const keyPath = path.join(certsDir, "dev-key.pem");
const certPath = path.join(certsDir, "dev-cert.pem");
const metaPath = path.join(certsDir, "meta.json");

export function getLanIpv4s() {
  const ips = new Set(["127.0.0.1"]);
  try {
    for (const addrs of Object.values(os.networkInterfaces())) {
      for (const addr of addrs ?? []) {
        if (addr.family === "IPv4" && !addr.internal) {
          ips.add(addr.address);
        }
      }
    }
  } catch {
    /* restricted environment */
  }
  return [...ips].sort();
}

export function ensureDevHttpsCerts() {
  const ips = getLanIpv4s();
  let needRegen = !fs.existsSync(keyPath) || !fs.existsSync(certPath);

  if (!needRegen && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      const prev = [...(meta.ips ?? [])].sort().join(",");
      const next = ips.join(",");
      if (prev !== next) needRegen = true;
    } catch {
      needRegen = true;
    }
  }

  if (needRegen) {
    fs.mkdirSync(certsDir, { recursive: true });
    const san = ["DNS:localhost", ...ips.map((ip) => `IP:${ip}`)].join(",");
    execSync(
      [
        "openssl req -x509 -newkey rsa:2048",
        `-keyout "${keyPath}"`,
        `-out "${certPath}"`,
        "-days 825 -nodes",
        '-subj "/CN=azarboon-dev-local"',
        `-addext "subjectAltName=${san}"`,
      ].join(" "),
      { stdio: "inherit" },
    );
    fs.writeFileSync(
      metaPath,
      JSON.stringify({ ips, generatedAt: new Date().toISOString() }, null, 2),
    );
    console.log(`\n   🔐 Dev HTTPS certs updated (SAN: ${san})\n`);
  }

  return { keyPath, certPath, ips };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  ensureDevHttpsCerts();
}