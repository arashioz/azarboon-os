import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  listLanIpv4Addresses,
  resolvePublicAppUrl,
} from './common/resolve-public-app-url';

function logNetworkHints(port: number, publicAppUrl: string | undefined) {
  const lanIps = listLanIpv4Addresses();
  // eslint-disable-next-line no-console
  console.log('\n--- Network (azarboon OS API) ---');
  // eslint-disable-next-line no-console
  console.log(`  Local:    http://127.0.0.1:${port}/api`);
  if (lanIps.length === 0) {
    // eslint-disable-next-line no-console
    console.log('  LAN IP:   (none detected — check Wi‑Fi / VPN)');
  } else {
    for (const ip of lanIps) {
      // eslint-disable-next-line no-console
      console.log(`  LAN IP:   http://${ip}:${port}/api`);
      // eslint-disable-next-line no-console
      console.log(
        `  Phone UI: https://${ip}:3000  →  PUBLIC_APP_URL=https://${ip}:3000`,
      );
    }
  }
  if (publicAppUrl) {
    // eslint-disable-next-line no-console
    console.log(`  PUBLIC_APP_URL (env): ${publicAppUrl}`);
    try {
      const envHost = new URL(publicAppUrl).hostname;
      if (lanIps.length > 0 && !lanIps.includes(envHost) && envHost !== 'localhost') {
        // eslint-disable-next-line no-console
        console.warn(
          `  ⚠ PUBLIC_APP_URL host "${envHost}" is not in current LAN IPs [${lanIps.join(', ')}] — update backend/.env`,
        );
      }
    } catch {
      /* ignore */
    }
  }
  // eslint-disable-next-line no-console
  console.log('---\n');
}

function allowLanOriginInDev(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

function createCorsOriginChecker(
  corsFromEnv: string[],
  config: ConfigService,
): (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
) => void {
  return (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    if (corsFromEnv.includes(origin)) {
      callback(null, true);
      return;
    }
    if (config.get<string>('NODE_ENV') === 'production') {
      callback(null, false);
      return;
    }
    try {
      const { hostname } = new URL(origin);
      callback(null, allowLanOriginInDev(hostname));
    } catch {
      callback(null, false);
    }
  };
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const http = app.getHttpAdapter().getInstance() as {
    set?: (key: string, value: unknown) => void;
  };
  http.set?.('trust proxy', 1);

  const config = app.get(ConfigService);

  const corsFromEnv = config
    .get<string>('CORS_ORIGIN', 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isDev = config.get<string>('NODE_ENV') !== 'production';

  app.enableCors({
    origin: isDev
      ? createCorsOriginChecker(corsFromEnv, config)
      : corsFromEnv,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api');

  const port = config.get<number>('PORT', 4000);
  const publicAppUrl = config.get<string>('PUBLIC_APP_URL');
  const resolvedPublic = resolvePublicAppUrl(
    publicAppUrl,
    config.get<string>('NODE_ENV'),
  );
  await app.listen(port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`azarboon OS API listening on http://0.0.0.0:${port}/api`);
  if (resolvedPublic !== publicAppUrl?.replace(/\/$/, '')) {
    // eslint-disable-next-line no-console
    console.log(`  QR / catalog links (dev): ${resolvedPublic}`);
  }
  logNetworkHints(port, publicAppUrl);
}

void bootstrap();