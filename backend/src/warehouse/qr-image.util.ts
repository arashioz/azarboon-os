import * as fs from 'fs';
import * as path from 'path';
import * as QRCode from 'qrcode';

// Nest compiles to CJS without esModuleInterop — normalize default export
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharpModule = require('sharp');
type SharpFn = (input?: string | Buffer) => import('sharp').Sharp;
const sharp: SharpFn =
  typeof sharpModule === 'function' ? sharpModule : sharpModule.default;

const QR_PIXEL_SIZE = 1024;
const LOGO_RATIO = 0.18;
const LOGO_PAD = 12;

function resolveLogoPath(): string | null {
  const candidates = [
    path.join(process.cwd(), 'assets', 'logo.png'),
    path.join(process.cwd(), '..', 'frontend', 'public', 'logo.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export async function writeBrandedQrPng(
  fullPath: string,
  payload: string,
): Promise<void> {
  const qrBuffer = await QRCode.toBuffer(payload, {
    type: 'png',
    width: QR_PIXEL_SIZE,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#3d2a1f',
      light: '#fffaf5',
    },
  });

  const logoPath = resolveLogoPath();
  if (!logoPath) {
    await fs.promises.writeFile(fullPath, qrBuffer);
    return;
  }

  const logoBox = Math.round(QR_PIXEL_SIZE * LOGO_RATIO);
  const logoBuffer = await sharp(logoPath)
    .resize(logoBox, logoBox, {
      fit: 'contain',
      background: { r: 255, g: 250, b: 245, alpha: 1 },
    })
    .extend({
      top: LOGO_PAD,
      bottom: LOGO_PAD,
      left: LOGO_PAD,
      right: LOGO_PAD,
      background: { r: 255, g: 250, b: 245, alpha: 1 },
    })
    .png()
    .toBuffer();

  const logoMeta = await sharp(logoBuffer).metadata();
  const overlayW = logoMeta.width ?? logoBox;
  const overlayH = logoMeta.height ?? logoBox;
  const left = Math.floor((QR_PIXEL_SIZE - overlayW) / 2);
  const top = Math.floor((QR_PIXEL_SIZE - overlayH) / 2);

  await sharp(qrBuffer)
    .composite([{ input: logoBuffer, left, top }])
    .png()
    .toFile(fullPath);
}