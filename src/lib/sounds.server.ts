/**
 * Galeria de sons personal: es desa a Railway Postgres perquè l'alumne la
 * trobi des de qualsevol ordinador, però cada so només és visible i audible
 * per a qui l'ha pujat.
 */
import type { Sql } from "./podcasts.server";
import type { Qui } from "./permisos.server";
import { sqlText, sqlInt, sqlBytea } from "./sqlLiteral";

export type SoundKind = "efecte" | "musica";

export interface SoundRow {
  id: number;
  name: string;
  emoji: string;
  mime: string;
  kind: SoundKind;
  owner_user_id: string | null;
  created_at: string;
}

const MAX_SOUND_BYTES = 8 * 1024 * 1024;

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

function decode(base64: string): Buffer {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return Buffer.from(bytes);
}

export async function listSounds(sql: Sql, ownerId: string): Promise<SoundRow[]> {
  await ensureSoundsSchema(sql);
  const rows = await sql.unsafe(`
    SELECT id, name, emoji, mime, kind, owner_user_id, created_at
      FROM sounds
     WHERE owner_user_id = ${sqlText(ownerId)}
     ORDER BY created_at DESC
     LIMIT 200
  `);
  return rows as unknown as SoundRow[];
}

export async function createSound(
  sql: Sql,
  data: { name: string; emoji: string; mime: string; kind: SoundKind; dataBase64: string; ownerId: string },
): Promise<SoundRow> {
  await ensureSoundsSchema(sql);
  const bytes = decode(data.dataBase64);
  if (bytes.length > MAX_SOUND_BYTES) {
    throw new Error("El so és massa gran (màxim 8 MB).");
  }
  const [row] = await sql.unsafe(`
    INSERT INTO sounds (name, emoji, mime, kind, data, owner_user_id)
    VALUES (${sqlText(data.name)}, ${sqlText(data.emoji)}, ${sqlText(data.mime)}, ${sqlText(data.kind)}, ${sqlBytea(bytes)}, ${sqlText(data.ownerId)})
    RETURNING id, name, emoji, mime, kind, owner_user_id, created_at
  `);
  return row as unknown as SoundRow;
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
