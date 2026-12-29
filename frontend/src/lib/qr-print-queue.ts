const STORAGE_KEY = "azarboon-qr-print-queue";

export type QueuedQrLabel = {
  code: string;
  imageUrl: string;
  label?: string;
  addedAt: number;
};

function readQueue(): QueuedQrLabel[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedQrLabel[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedQrLabel[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function getPrintQueue(): QueuedQrLabel[] {
  return readQueue().sort((a, b) => a.addedAt - b.addedAt);
}

export function addToPrintQueue(entry: Omit<QueuedQrLabel, "addedAt">) {
  const queue = readQueue();
  const exists = queue.some((q) => q.code === entry.code);
  if (exists) return queue;
  const next = [...queue, { ...entry, addedAt: Date.now() }];
  writeQueue(next);
  return next;
}

export function removeFromPrintQueue(code: string) {
  const next = readQueue().filter((q) => q.code !== code);
  writeQueue(next);
  return next;
}

export function clearPrintQueue() {
  writeQueue([]);
}

export function isInPrintQueue(code: string): boolean {
  return readQueue().some((q) => q.code === code);
}