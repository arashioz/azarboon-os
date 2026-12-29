import * as ImagePicker from "expo-image-picker";
import jsQR from "jsqr";

type Point = { x: number; y: number };

function loadWebImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("بارگذاری تصویر ناموفق"));
    img.src = uri;
  });
}

export async function decodeQrFromImageUri(uri: string): Promise<string | null> {
  if (typeof document === "undefined") {
    return null;
  }
  const img = await loadWebImage(uri);
  const canvas = document.createElement("canvas");
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const code = jsQR(data.data, w, h);
  return code?.data ?? null;
}

export async function pickAndDecodeQr(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error("برای انتخاب عکس QR به گالری اجازه دهید.");
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
  });
  if (res.canceled || !res.assets[0]?.uri) return null;
  const raw = await decodeQrFromImageUri(res.assets[0].uri);
  return raw;
}

export function webInsecureForCamera(): boolean {
  if (typeof window === "undefined") return false;
  return !window.isSecureContext;
}