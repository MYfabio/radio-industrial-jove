/**
 * Galeria de sons personal: es desa a Railway Postgres perquè l'alumne la
 * trobi des de qualsevol ordinador, però cada so només és visible i audible
 * per a qui l'ha pujat.
 */
import type { Sql } from "./podcasts.server";
import type { Qui } from "./permisos.server";
import { sniffAudio } from "./media.server";
import { sqlText, sqlInt, sqlBytea } from "./sqlLiteral";
import { st } from "./i18n/server";
import { sonsMessages } from "./i18n/messages/sons";
import {
  LIMIT_PARAMS,
  MAX_SOUND_BYTES,
  MAX_SOUND_NAME,
  soundLimitHit,
  type SoundLimit,
  type SoundUsage,
} from "./soundLimits";

export type SoundKind = "efecte" | "musica";

export interface SoundRow {
  id: number;
  name: string;
  emoji: string;
  mime: string;
  kind: SoundKind;
  owner_user_id: string | null;
  created_at: string;
  bytes: number;
}

const SOUND_COLUMNS = `id, name, emoji, mime, kind, owner_user_id, created_at, octet_length(data) AS bytes`;

export async function ensureSoundsSchema(sql: Sql) {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS sounds (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL,
      mime TEXT NOT NULL,
      data BYTEA NOT NULL,
      owner_user_id TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await sql.unsafe(`ALTER TABLE sounds ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'efecte'`);
}

export async function listSounds(sql: Sql, ownerId: string): Promise<SoundRow[]> {
  await ensureSoundsSchema(sql);
  const rows = await sql.unsafe(`
    SELECT ${SOUND_COLUMNS}
      FROM sounds
     WHERE owner_user_id = ${sqlText(ownerId)}
     ORDER BY created_at DESC
     LIMIT 200
  `);
  return rows as unknown as SoundRow[];
}

const isKind = (kind: unknown): kind is SoundKind =>
  kind === "efecte" || kind === "musica";

function cleanName(name: unknown): string {
  const clean = String(name ?? "").trim().slice(0, MAX_SOUND_NAME);
  if (!clean) throw new Error(st(sonsMessages, "nameRequired"));
  return clean;
}

export async function createSound(
  sql: Sql,
  data: { name: string; emoji: string; kind: SoundKind; dataBase64: string; ownerId: string },
): Promise<SoundRow> {
  const reject = (key: SoundLimit | "notAudio" | "uploadFailed"): never => {
    throw new Error(st(sonsMessages, key, LIMIT_PARAMS));
  };
  const name = cleanName(data.name);
  if (!isKind(data.kind) || typeof data.dataBase64 !== "string") return reject("uploadFailed");
  // Es mira la mida abans de descodificar, per no gastar memòria amb un fitxer enorme.
  if (data.dataBase64.length > Math.ceil(MAX_SOUND_BYTES / 3) * 4) return reject("tooBig");
  const bytes = Buffer.from(data.dataBase64, "base64");
  const mime = sniffAudio(bytes);
  if (!mime) return reject("notAudio");

  await ensureSoundsSchema(sql);
  return await sql.begin(async (tx) => {
    // Un sol so alhora per persona: dues pujades simultànies no poden saltar-se el límit.
    await tx.unsafe(`SELECT pg_advisory_xact_lock(hashtext(${sqlText(`sounds:${data.ownerId}`)}))`);
    const [usage] = await tx.unsafe(`
      SELECT COUNT(*)::int AS count, COALESCE(SUM(octet_length(data)), 0)::int AS bytes
        FROM sounds WHERE owner_user_id = ${sqlText(data.ownerId)}
    `);
    const limit = soundLimitHit(usage as unknown as SoundUsage, bytes.length);
    if (limit) return reject(limit);
    const [row] = await tx.unsafe(`
      INSERT INTO sounds (name, emoji, mime, kind, data, owner_user_id)
      VALUES (${sqlText(name)}, ${sqlText(String(data.emoji ?? "").slice(0, 8) || "🎵")}, ${sqlText(mime)}, ${sqlText(data.kind)}, ${sqlBytea(bytes)}, ${sqlText(data.ownerId)})
      RETURNING ${SOUND_COLUMNS}
    `);
    return row as unknown as SoundRow;
  }) as SoundRow;
}

/** Canvia el nom o el tipus d'un so propi (el tipus decideix on surt a l'estudi). */
export async function updateSound(
  sql: Sql,
  data: { id: number; name: string; kind: SoundKind; ownerId: string },
) {
  const name = cleanName(data.name);
  if (!isKind(data.kind)) throw new Error(st(sonsMessages, "notFound"));
  const rows = await sql.unsafe(`
    UPDATE sounds SET name = ${sqlText(name)}, kind = ${sqlText(data.kind)}
     WHERE id = ${sqlInt(data.id)} AND owner_user_id = ${sqlText(data.ownerId)}
    RETURNING id
  `);
  if (rows.length === 0) throw new Error(st(sonsMessages, "notFound"));
  return { ok: true };
}

export async function getSoundData(sql: Sql, id: number, ownerId: string) {
  const [row] = await sql.unsafe(
    `SELECT data, mime FROM sounds WHERE id = ${sqlInt(id)} AND owner_user_id = ${sqlText(ownerId)}`,
  );
  if (!row) return null;
  return { data: row["data"] as Uint8Array, mime: row["mime"] as string };
}

export async function deleteSound(sql: Sql, id: number, qui: Qui) {
  const [row] = await sql.unsafe(`
    SELECT s.owner_user_id, o.school_id AS owner_school_id
      FROM sounds s LEFT JOIN profiles o ON o.auth_user_id = s.owner_user_id
     WHERE s.id = ${sqlInt(id)}
  `);
  if (!row) return { ok: true };
  // El coordinador només pot esborrar sons de gent de la seva escola.
  const coordinator =
    qui.superAdmin ||
    (qui.role === "coordinador" &&
      qui.schoolId !== null &&
      row["owner_school_id"] === qui.schoolId);
  if (row["owner_user_id"] !== qui.userId && !coordinator) {
    throw new Error("Només qui l'ha pujat (o el coordinador del seu centre) pot esborrar aquest so.");
  }
  await sql.unsafe(`DELETE FROM sounds WHERE id = ${sqlInt(id)}`);
  return { ok: true };
}
