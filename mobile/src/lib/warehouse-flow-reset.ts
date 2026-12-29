/** بعد از اتصال/ثبت موفق QR — اسکن و فلوهای مرتبط را خالی کن */
type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeWarehouseFlowReset(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function requestWarehouseFlowReset(): void {
  for (const fn of listeners) fn();
}