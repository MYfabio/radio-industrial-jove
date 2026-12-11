/**
 * Límits de la biblioteca de sons de cada persona. Els fa complir el servidor
 * (sounds.server.ts); la pantalla els fa servir per avisar abans de pujar res.
 */
const MB = 1024 * 1024;

export const MAX_SOUNDS = 20;
export const MAX_SOUND_BYTES = 8 * MB;
export const MAX_LIBRARY_BYTES = 40 * MB;
export const MAX_SOUND_NAME = 24;

export interface SoundUsage {
  count: number;
  bytes: number;
}

export type SoundLimit = "tooBig" | "tooMany" | "libraryFull";

/** Quin límit se superaria si s'hi afegís un so de `size` bytes; null si hi cap. */
export function soundLimitHit(
  usage: SoundUsage,
  size: number,
): SoundLimit | null {
  if (size > MAX_SOUND_BYTES) return "tooBig";
  if (usage.count >= MAX_SOUNDS) return "tooMany";
  if (usage.bytes + size > MAX_LIBRARY_BYTES) return "libraryFull";
  return null;
}

export function soundUsage(sounds: { bytes: number }[]): SoundUsage {
  return {
    count: sounds.length,
    bytes: sounds.reduce((n, s) => n + s.bytes, 0),
  };
}

/** Megabytes amb un decimal com a molt, en el format de la llengua. */
export function formatMb(bytes: number, locale: string): string {
  return (bytes / MB).toLocaleString(locale, { maximumFractionDigits: 1 });
}

export const LIMIT_PARAMS = {
  maxSounds: MAX_SOUNDS,
  maxSoundMb: MAX_SOUND_BYTES / MB,
  maxLibraryMb: MAX_LIBRARY_BYTES / MB,
};
