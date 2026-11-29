/**
 * Àudios i caràtules: quins tipus s'accepten, amb quin tipus se serveixen i
 * les adreces signades dels que no són públics.
 *
 * El tipus es decideix sempre mirant els primers bytes del fitxer, mai el que
 * digui el navegador: així no es pot colar una pàgina HTML ni un SVG fent-los
 * passar per un àudio o una foto.
 *
 * Les etiquetes <audio> i <img> no poden enviar la sessió, per això el que no
 * és públic es demana amb una signatura que caduca. Només la rep qui ja ha
 * pogut veure el pòdcast en una llista (panell, "El meu espai", mur de classe
 * o d'escola).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type MediaKind = "audio" | "cover";

const ascii = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.subarray(from, to));

const startsWith = (b: Uint8Array, sig: number[]) =>
  sig.every((v, i) => b[i] === v);

const IMAGE_BRANDS = new Set([
  "avif",
  "avis",
  "heic",
  "heix",
  "hevc",
  "mif1",
  "msf1",
]);

/** Tipus d'àudio reconegut pels bytes; null si no és cap àudio conegut. */
export function sniffAudio(b: Uint8Array): string | null {
  if (b.length < 12) return null;
  if (startsWith(b, [0x1a, 0x45, 0xdf, 0xa3])) return "audio/webm";
  if (ascii(b, 0, 4) === "OggS") return "audio/ogg";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WAVE")
    return "audio/wav";
  if (ascii(b, 0, 4) === "fLaC") return "audio/flac";
  if (ascii(b, 4, 8) === "ftyp" && !IMAGE_BRANDS.has(ascii(b, 8, 12)))
    return "audio/mp4";
  if (ascii(b, 0, 3) === "ID3") return "audio/mpeg";
  if (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)
    return (b[1]! & 0xf6) === 0xf0 ? "audio/aac" : "audio/mpeg";
  return null;
}

/** Tipus d'imatge de mapa de bits reconegut pels bytes (l'SVG no s'accepta). */
export function sniffImage(b: Uint8Array): string | null {
  if (b.length < 12) return null;
  if (startsWith(b, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "image/png";
  if (ascii(b, 0, 4) === "GIF8") return "image/gif";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP")
    return "image/webp";
  if (ascii(b, 4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(b, 8, 12)))
    return "image/avif";
  if (ascii(b, 0, 2) === "BM") return "image/bmp";
  return null;
}

/** Tipus antics desats a la base que se segueixen servint tal qual (cap d'ells executa res). */
const LEGACY_TYPES: Record<MediaKind, Set<string>> = {
  audio: new Set([
    "audio/webm",
    "audio/ogg",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/wav",
    "audio/x-wav",
    "audio/aac",
    "audio/x-m4a",
    "audio/flac",
  ]),
  cover: new Set([
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/avif",
    "image/bmp",
  ]),
};

/** Capçaleres per servir un fitxer pujat per algú altre sense que pugui executar res. */
export function mediaHeaders(
  kind: MediaKind,
  data: Uint8Array,
  storedMime: string,
  isPublic: boolean,
): Record<string, string> {
  const stored = storedMime.split(";")[0]!.trim().toLowerCase();
  const type =
    (kind === "audio" ? sniffAudio(data) : sniffImage(data)) ??
    (LEGACY_TYPES[kind].has(stored) ? stored : null);
  return {
    "Content-Type": type ?? "application/octet-stream",
    "Content-Disposition": type ? "inline" : "attachment",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'",
    // Sense "immutable": si el docent retira un pòdcast, ha de deixar de sortir aviat.
    "Cache-Control": isPublic
      ? "public, max-age=3600"
      : "private, max-age=3600",
    ...(isPublic ? { "Access-Control-Allow-Origin": "*" } : {}),
    "X-Robots-Tag": "noindex",
  };
}

/** Secret del servidor; si no se n'ha posat cap de propi, es deriva de la connexió a la base. */
function secret(): string {
  const value =
    process.env["MEDIA_URL_SECRET"] || process.env["RAILWAY_DATABASE_URL"];
  if (!value) throw new Error("Falta la variable RAILWAY_DATABASE_URL.");
  return value;
}

function signature(kind: MediaKind, id: number, exp: number): string {
  return createHmac("sha256", secret())
    .update(`radio-media:${kind}:${id}:${exp}`)
    .digest("base64url");
}

const STEP = 6 * 60 * 60;
const MIN_LIFE = 18 * 60 * 60;

export function mediaPath(kind: MediaKind, id: number): string {
  return `/api/public/${kind}/${id}`;
}

/** Adreça que funciona entre 18 i 24 hores (la mateixa durant 6 h, per aprofitar la memòria cau). */
export function signedMediaPath(
  kind: MediaKind,
  id: number,
  now = Date.now(),
): string {
  const exp = Math.floor(now / 1000 / STEP) * STEP + STEP + MIN_LIFE;
  return `${mediaPath(kind, id)}?exp=${exp}&sig=${signature(kind, id, exp)}`;
}

export function hasValidSignature(
  kind: MediaKind,
  id: number,
  url: URL,
  now = Date.now(),
): boolean {
  const exp = Number(url.searchParams.get("exp"));
  const sig = url.searchParams.get("sig");
  if (!sig || !Number.isSafeInteger(exp) || exp * 1000 < now) return false;
  const expected = Buffer.from(signature(kind, id, exp));
  const given = Buffer.from(sig);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Respon /api/public/audio/:id i /api/public/cover/:id. */
export async function serveMedia(
  kind: MediaKind,
  rawId: string,
  request: Request,
): Promise<Response> {
  const notFound = () => new Response("Not found", { status: 404 });
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) return notFound();
  const { getSql, getAudio, getCover, isPublicPodcast } =
    await import("./podcasts.server");
  const sql = getSql();
  try {
    const isPublic = await isPublicPodcast(sql, id);
    if (!isPublic && !hasValidSignature(kind, id, new URL(request.url)))
      return notFound();
    const found =
      kind === "audio" ? await getAudio(sql, id) : await getCover(sql, id);
    if (!found) return notFound();
    return new Response(new Uint8Array(found.data), {
      headers: mediaHeaders(kind, found.data, found.mime, isPublic),
    });
  } finally {
    await sql.end();
  }
}
