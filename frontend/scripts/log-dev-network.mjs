import os from "node:os";

const port = Number(process.env.PORT) || 3000;
const proto = "https";
const ips = [];

try {
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        ips.push(addr.address);
      }
    }
  }
} catch {
  /* ignore */
}

ips.sort();

console.log("\n--- Network (azarboon OS UI / Next.js) ---");
console.log(`  Local:    ${proto}://localhost:${port}/login`);
if (ips.length === 0) {
  console.log("  LAN IP:   (none detected — Wi‑Fi / hotspot?)");
} else {
  for (const ip of ips) {
    console.log(`  Phone:    ${proto}://${ip}:${port}/login`);
    console.log(
      `            ${proto}://${ip}:${port}/  (accept self-signed cert)`,
    );
  }
}
console.log("  API:      same host /api → proxied to backend :4000");
console.log("---\n");