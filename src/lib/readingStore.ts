import type { AuraReading } from "@/types";

/**
 * In-memory hand-off between the camera flow and the result screen.
 *
 * We avoid passing the full reading through navigation params (it would
 * serialize awkwardly and stringifying the signals object isn't great for
 * URL-based routers). Instead, the reading is keyed by id and looked up by
 * the result screen on mount. The map is intentionally tiny and not
 * persisted — finished readings are exported via save/share, not history.
 */

const store = new Map<string, { reading: AuraReading; imageUri: string }>();

export function setReading(reading: AuraReading, imageUri: string): void {
  store.set(reading.id, { reading, imageUri });
}

export function getReading(id: string) {
  return store.get(id);
}

export function clearReading(id: string): void {
  store.delete(id);
}
