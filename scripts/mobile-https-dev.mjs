import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ensureDevHttpsCerts,
  getLanIpv4s,
} from "./ensure-dev-https-certs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOBILE_HTTP_PORT = Number(process.env.MOBILE_HTTP_PORT) || 8081;
const MOBILE_HTTPS_PORT = Number(process.env.MOBILE_HTTPS_PORT) || 8443;
const API_HTTP_PORT = Number(process.env.API_HTTP_PORT) || 4000;
const API_HTTPS_PORT = Number(process.env.API_HTTPS_PORT) || 4443;
const USE_SINGLE_GATEWAY = process.env.MOBILE_HTTPS_SPLIT !== "1";

function upsertEnvLine(filePath, key, value) {
  const line = `${key}=${value}`;
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  content = re.test(content)
    ? content.replace(re, line)
    : `${content.trimEnd()}${content.endsWith("\n") || !content ? "" : "\n"}${line}\n`;
  fs.writeFileSync(filePath, content);
}

function waitForHttp(port, path = "/", attempts = 60) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      n += 1;
      const req = http.get(
        { hostname: "127.0.0.1", port, path, timeout: 2000 },
        (res) => {
          res.resume();
          resolve();
        },
      );
      req.on("error", () => {
        if (n >= attempts) reject(new Error(`port ${port} not ready`));
        else setTimeout(tick, 1000);
      });
      req.on("timeout", () => {
        req.destroy();
        if (n >= attempts) reject(new Error(`port ${port} timeout`));
        else setTimeout(tick, 1000);
      });
    };
    tick();
  });
}

function createHttpsGateway(httpsPort, metroPort, apiPort, keyPath, certPath) {
  const key = fs.readFileSync(keyPath);
  const cert = fs.readFileSync(certPath);

  function forward(req, res, targetPort) {
    const proxy = http.request(
      {
        hostname: "127.0.0.1",
        port: targetPort,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${targetPort}` },
      },
      (pres) => {
        res.writeHead(pres.statusCode ?? 502, pres.headers);
        pres.pipe(res);
      },
    );
    proxy.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end("Bad gateway");
    });
    req.pipe(proxy);
  }

  const server = https.createServer({ key, cert }, (req, res) => {
    const p = req.url ?? "/";
    if (p.startsWith("/api")) forward(req, res, apiPort);
    else forward(req, res, metroPort);
  });

  server.on("upgrade", (req, socket, head) => {
    const proxyReq = http.request({
      hostname: "127.0.0.1",
      port: metroPort,
      path: req.url,
      method: req.method,
      headers: req.headers,
    });
    proxyReq.on("upgrade", (proxyRes, proxySocket, proxyHead) => {
      let raw = `HTTP/1.1 ${proxyRes.statusCode} ${proxyRes.statusMessage}\r\n`;
      for (const [k, v] of Object.entries(proxyRes.headers)) {
        if (v != null) {
          raw += `${k}: ${Array.isArray(v) ? v.join(", ") : v}\r\n`;
        }
      }
      raw += "\r\n";
      socket.write(raw);
      if (proxyHead?.length) proxySocket.write(proxyHead);
      proxySocket.pipe(socket);
      socket.pipe(proxySocket);
    });
    proxyReq.on("error", () => socket.destroy());
    proxyReq.end();
  });

  server.listen(httpsPort, "0.0.0.0", () => {
    console.log(
      `   Gateway https://0.0.0.0:${httpsPort}  (اپ + /api → :${apiPort})`,
    );
  });
  return server;
}

function runSslProxy(name, sourcePort, targetPort, keyPath, certPath) {
  const bin = path.join(root, "node_modules", ".bin", "local-ssl-proxy");
  const args = [
    "--source",
    String(sourcePort),
    "--target",
    String(targetPort),
    "--key",
    keyPath,
    "--cert",
    certPath,
  ];
  const child = spawn(bin, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, OPENSSL_CONF: "/dev/null" },
  });
  child.on("exit", (code) => {
    if (code) console.error(`[${name}] proxy exited ${code}`);
  });
  return child;
}

function runExpo() {
  const mobileDir = path.join(root, "mobile");
  const shell = process.platform === "win32";
  const child = spawn(
    shell ? "npm.cmd" : "npm",
    ["start"],
    {
      cwd: mobileDir,
      stdio: "inherit",
      shell,
      env: {
        ...process.env,
        RCT_METRO_PORT: String(MOBILE_HTTP_PORT),
      },
    },
  );
  return child;
}

function pickLanIp(candidates) {
  const ips = candidates.filter((ip) => ip !== "127.0.0.1");
  return (
    ips.find((ip) => ip.startsWith("192.168.")) ??
    ips.find((ip) => ip.startsWith("10.")) ??
    ips.find((ip) => !ip.startsWith("169.254.")) ??
    ips[0] ??
    "127.0.0.1"
  );
}

const ips = getLanIpv4s().filter((ip) => ip !== "127.0.0.1");
const lanIp = pickLanIp(ips);

console.log("\n📱 azarboon mobile — HTTPS (self-signed, مثل Next)\n");

const { keyPath, certPath } = ensureDevHttpsCerts();

const apiUrl = USE_SINGLE_GATEWAY
  ? `https://${lanIp}:${MOBILE_HTTPS_PORT}/api`
  : `https://${lanIp}:${API_HTTPS_PORT}/api`;
const appUrl = `https://${lanIp}:${MOBILE_HTTPS_PORT}`;

upsertEnvLine(path.join(root, "mobile", ".env"), "EXPO_PUBLIC_API_URL", apiUrl);
upsertEnvLine(
  path.join(root, "backend", ".env"),
  "PUBLIC_APP_URL",
  appUrl,
);

console.log(`   ✓ mobile/.env  EXPO_PUBLIC_API_URL=${apiUrl}`);
console.log(`   ✓ backend/.env PUBLIC_APP_URL=${appUrl}\n`);

let expo = null;
let needsExpo = true;
try {
  await waitForHttp(MOBILE_HTTP_PORT, "/", 2);
  console.log(`   Metro already on :${MOBILE_HTTP_PORT}`);
  needsExpo = false;
} catch {
  console.log(`   Starting Expo Metro on :${MOBILE_HTTP_PORT}…`);
  expo = runExpo();
}

try {
  await waitForHttp(API_HTTP_PORT, "/api/health", 3);
  console.log(`   API on :${API_HTTP_PORT}`);
} catch {
  console.warn(
    `\n   ⚠ API :${API_HTTP_PORT} نیست — اول backend را بالا بیاور: npm run backend:dev\n`,
  );
}

if (needsExpo) {
  await waitForHttp(MOBILE_HTTP_PORT, "/", 90);
}

const children = [];
if (USE_SINGLE_GATEWAY) {
  children.push(
    createHttpsGateway(
      MOBILE_HTTPS_PORT,
      MOBILE_HTTP_PORT,
      API_HTTP_PORT,
      keyPath,
      certPath,
    ),
  );
} else {
  children.push(
    runSslProxy(
      "mobile-ui",
      MOBILE_HTTPS_PORT,
      MOBILE_HTTP_PORT,
      keyPath,
      certPath,
    ),
    runSslProxy(
      "mobile-api",
      API_HTTPS_PORT,
      API_HTTP_PORT,
      keyPath,
      certPath,
    ),
  );
}
if (expo) children.push(expo);

console.log("\n--- گوشی (همان Wi‑Fi) — گواهی را بپذیرید ---");
for (const ip of ips.length ? ips : [lanIp]) {
  console.log(`   فقط این آدرس: https://${ip}:${MOBILE_HTTPS_PORT}`);
  console.log(`   API خودکار:   https://${ip}:${MOBILE_HTTPS_PORT}/api/health`);
}
console.log("\n   دوربین / ویس در مرورگر فقط با همین آدرس https کار می‌کند.\n");

const shutdown = () => {
  for (const c of children) c.kill("SIGTERM");
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);