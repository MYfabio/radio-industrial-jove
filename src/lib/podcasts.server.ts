/**
 * Accés a la base de dades de pòdcasts allotjada a Railway Postgres.
 * Tot (fitxa + àudio + caràtula) es desa aquí: no depèn de cap emmagatzematge extern.
 */
import postgres from "postgres";
import { ensureClassesSchema } from "./classes.server";
import { ensureSchoolsSchema } from "./schools.server";
import { sqlText, sqlInt, sqlTextArray, sqlBytea } from "./sqlLiteral";
import { ambitDocentSql, OWNER_JOIN, type Qui } from "./permisos.server";
import {
  sniffAudio,
  sniffImage,
  mediaPath,
  signedMediaPath,
} from "./media.server";

export type Sql = ReturnType<typeof postgres>;

export function getSql(): Sql {
  const url = process.env["RAILWAY_DATABASE_URL"];
  if (!url) throw new Error("Falta la variable RAILWAY_DATABASE_URL.");
  return postgres(url, {
    ssl: { rejectUnauthorized: false },
    connect_timeout: 10,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    // Connexió darrere d'un pooler que no permet a Postgres determinar el
    // tipus dels paràmetres ("could not determine data type of parameter",
    // SQLSTATE 42P18). Per això totes les consultes d'aquest projecte
    // incrusten els valors com a literals ja escapats (sql.unsafe + helpers
    // de src/lib/sqlLiteral.ts) en lloc de fer-los servir com a paràmetres.
    // fetch_types s'ha de deixar activat (per defecte): és el que permet a
    // la llibreria interpretar columnes de tipus llista (com tags) — la
    // seva pròpia consulta interna no fa servir paràmetres, així que no
    // topa amb el problema del pooler.
    prepare: false,
  });
}

export async function ensureSchema(sql: Sql) {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS podcasts (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      "desc" TEXT,
      cat TEXT,
      author TEXT,
      tags TEXT[],
      audio_url TEXT,
      transcript TEXT,
      dur INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pendent',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS audio_data BYTEA`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS audio_mime TEXT`,
  );
  await sql.unsafe(`ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS cover TEXT`);
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS cover_data BYTEA`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS cover_mime TEXT`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS template TEXT`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS teacher_note TEXT`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS class_id INTEGER`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS owner_user_id TEXT`,
  );
  await sql.unsafe(
    `ALTER TABLE podcasts ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE`,
  );
  await sql.unsafe(`ALTER TABLE podcasts ALTER COLUMN audio_url DROP NOT NULL`);
  // Les llistes fan JOIN amb schools per saber si un pòdcast és públic.
  await ensureSchoolsSchema(sql);
}

export interface PodcastRow {
  id: number;
  title: string;
  desc: string | null;
  cat: string | null;
  author: string | null;
  tags: string[] | null;
  audio_url: string | null;
  transcript: string | null;
  dur: number;
  status: string;
  cover: string | null;
  template: string | null;
  teacher_note: string | null;
  publish_at: string | null;
  created_at: string;
  /** El docent l'ha destacat: surt a la capçalera del mur. */
  featured?: boolean;
  has_cover_image?: boolean;
  class_id: number | null;
  class_name: string | null;
  school_id: number | null;
  share_to_school: boolean | null;
  class_owner_id: string | null;
  /** Aprovat, ja publicat i visible per a qualsevol (té pàgina pròpia a /podcast/$id). */
  is_public?: boolean;
  /** Adreça per escoltar-lo; signada i amb caducitat si no és públic. */
  audio_src: string;
  /** Adreça de la caràtula (null si no en té de pròpia). */
  cover_src: string | null;
}

const APPROVED_WHERE = `p.status = 'aprovat' AND (p.publish_at IS NULL OR p.publish_at <= now())`;

/**
 * Públic = es pot obrir sense sessió: o bé és del mur obert (sense classe),
 * o bé la classe el comparteix al mur de l'escola i l'escola permet
 * compartir fora del centre.
 */
const PUBLIC_WHERE = `(${APPROVED_WHERE} AND (p.class_id IS NULL OR (c.share_to_school = TRUE AND COALESCE(s.allow_external_sharing, FALSE) = TRUE)))`;

const LIST_COLUMNS = `p.id, p.title, p."desc", p.cat, p.author, p.tags, p.audio_url, p.transcript,
  p.dur, p.status, p.cover, p.template, p.teacher_note, p.publish_at, p.created_at, p.featured,
  (p.cover_data IS NOT NULL) AS has_cover_image, p.class_id, c.name AS class_name,
  c.school_id, c.share_to_school, c.created_by AS class_owner_id,
  ${PUBLIC_WHERE} AS is_public`;
const LIST_FROM = `podcasts p LEFT JOIN classes c ON c.id = p.class_id LEFT JOIN schools s ON s.id = c.school_id`;

/** Afegeix a cada fitxa les adreces de l'àudio i la caràtula. */
function withMedia(rows: unknown): PodcastRow[] {
  return (rows as PodcastRow[]).map((p) => {
    const path = p.is_public ? mediaPath : signedMediaPath;
    return {
      ...p,
      audio_src: path("audio", p.id),
      cover_src: p.has_cover_image ? path("cover", p.id) : null,
    };
  });
}

/** El comentari del docent és privat: mai als murs ni a qui no li pertoca. */
function withoutPrivate(p: PodcastRow): PodcastRow {
  return { ...p, teacher_note: null, class_owner_id: null };
}

export interface NewPodcast {
  title: string;
  desc: string | null;
  cat: string | null;
  author: string | null;
  tags: string[];
  transcript: string | null;
  dur: number;
  template: string | null;
  cover: string | null;
  audioBase64: string;
  audioMime: string;
  coverBase64: string | null;
  coverMime: string | null;
  publishAt: string | null;
  classId: number | null;
  ownerId: string | null;
  origin: string;
}

function decode(base64: string) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return Buffer.from(bytes);
}

export async function createPodcast(sql: Sql, data: NewPodcast) {
  await ensureSchema(sql);
  const audio = decode(data.audioBase64);
  const cover = data.coverBase64 ? decode(data.coverBase64) : null;
  // El tipus el diuen els bytes, no el navegador.
  const audioMime = sniffAudio(audio);
  if (!audioMime) throw new Error("INVALID_AUDIO");
  const coverMime = cover ? sniffImage(cover) : null;
  if (cover && !coverMime) throw new Error("INVALID_COVER");

  const [row] = await sql.unsafe(`
    INSERT INTO podcasts (
      title, "desc", cat, author, tags, transcript, dur, status,
      template, cover, audio_data, audio_mime, cover_data, cover_mime, publish_at, class_id, owner_user_id
    ) VALUES (
      ${sqlText(data.title)}, ${sqlText(data.desc)}, ${sqlText(data.cat)}, ${sqlText(data.author)}, ${sqlTextArray(data.tags)},
      ${sqlText(data.transcript)}, ${sqlInt(Math.round(data.dur || 0))}, 'pendent',
      ${sqlText(data.template)}, ${sqlText(data.cover)}, ${sqlBytea(audio)}, ${sqlText(audioMime)},
      ${sqlBytea(cover)}, ${sqlText(coverMime)}, ${sqlText(data.publishAt)}::timestamptz, ${sqlInt(data.classId)}, ${sqlText(data.ownerId)}
    )
    RETURNING id
  `);

  const id = row!["id"] as number;
  const audioUrl = `${data.origin.replace(/\/$/, "")}/api/public/audio/${id}`;
  await sql.unsafe(
    `UPDATE podcasts SET audio_url = ${sqlText(audioUrl)} WHERE id = ${sqlInt(id)}`,
  );
  return { id, audio_url: audioUrl };
}

/** Mur obert (/mur): pòdcasts sense classe (gravats fora de qualsevol escola). */
export async function listApproved(sql: Sql) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const rows = await sql.unsafe(`
    SELECT ${LIST_COLUMNS} FROM ${LIST_FROM}
    WHERE ${APPROVED_WHERE} AND p.class_id IS NULL
    ORDER BY COALESCE(p.publish_at, p.created_at) DESC
    LIMIT 200
  `);
  return withMedia(rows).map(withoutPrivate);
}

/** Mur d'una escola (/escola/$slug): classes que han triat compartir-hi. */
export async function listApprovedForSchool(sql: Sql, schoolId: number) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const rows = await sql.unsafe(`
    SELECT ${LIST_COLUMNS} FROM ${LIST_FROM}
    WHERE ${APPROVED_WHERE} AND c.school_id = ${sqlInt(schoolId)} AND c.share_to_school = TRUE
    ORDER BY COALESCE(p.publish_at, p.created_at) DESC
    LIMIT 200
  `);
  return withMedia(rows).map(withoutPrivate);
}

/** Mur d'una classe (/classe/$code): sempre accessible amb el codi, sense cap altre filtre. */
export async function listApprovedForClass(sql: Sql, classId: number) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const rows = await sql.unsafe(`
    SELECT ${LIST_COLUMNS} FROM ${LIST_FROM}
    WHERE ${APPROVED_WHERE} AND p.class_id = ${sqlInt(classId)}
    ORDER BY COALESCE(p.publish_at, p.created_at) DESC
    LIMIT 200
  `);
  return withMedia(rows).map(withoutPrivate);
}

/** Panell del mestre: els pòdcasts del seu àmbit (vegeu ambitDocentSql). */
export async function listAll(sql: Sql, qui: Qui) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const rows = await sql.unsafe(`
    SELECT ${LIST_COLUMNS} FROM ${LIST_FROM} ${OWNER_JOIN}
    WHERE ${ambitDocentSql(qui)}
    ORDER BY p.created_at DESC LIMIT 300
  `);
  return withMedia(rows);
}

/** "El meu espai": els pòdcasts publicats per aquest usuari, del més nou al més vell. */
export async function listMine(sql: Sql, ownerId: string) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const rows = await sql.unsafe(
    `SELECT ${LIST_COLUMNS} FROM ${LIST_FROM} WHERE p.owner_user_id = ${sqlText(ownerId)} ORDER BY p.created_at DESC LIMIT 200`,
  );
  return withMedia(rows);
}

/**
 * "El meu espai": els pòdcasts que aquest usuari ha marcat com a preferits.
 * Marcar-ne un no dona cap permís: només surten els que ja podria veure
 * (públics, propis, del seu àmbit docent, o aprovats d'una classe seva o del
 * mur de la seva escola).
 */
export async function listFavoritesForUser(sql: Sql, qui: Qui) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const { ensureFavoritesSchema } = await import("./favorites.server");
  await ensureFavoritesSchema(sql);
  const me = sqlText(qui.userId);
  const manages = `COALESCE(p.owner_user_id = ${me} OR ${ambitDocentSql(qui)}, FALSE)`;
  const myClass = `p.class_id IN (
      SELECT class_id FROM class_members WHERE auth_user_id = ${me}
      UNION SELECT class_id FROM profiles WHERE auth_user_id = ${me} AND class_id IS NOT NULL)`;
  const mySchoolWall =
    qui.schoolId === null
      ? "FALSE"
      : `(c.share_to_school = TRUE AND c.school_id = ${sqlInt(qui.schoolId)})`;
  const rows = await sql.unsafe(`
    SELECT ${LIST_COLUMNS}, ${manages} AS manages FROM ${LIST_FROM} ${OWNER_JOIN}
     JOIN favorites f ON f.podcast_id = p.id
     WHERE f.auth_user_id = ${me}
       AND (${PUBLIC_WHERE} OR ${manages}
            OR (${APPROVED_WHERE} AND (${myClass} OR ${mySchoolWall})))
     ORDER BY f.created_at DESC`);
  return withMedia(rows).map((row) => {
    const { manages: mine, ...p } = row as PodcastRow & { manages?: boolean };
    return mine ? p : withoutPrivate(p);
  });
}

export interface PodcastEdit {
  title: string;
  desc: string | null;
  cat: string | null;
  tags: string[];
}

/** El pòdcast, amb si és a l'àmbit docent de qui demana. Error si no existeix. */
async function accessTo(sql: Sql, id: number, qui: Qui) {
  const [row] = await sql.unsafe(`
    SELECT p.owner_user_id, COALESCE(${ambitDocentSql(qui)}, FALSE) AS in_scope
      FROM ${LIST_FROM} ${OWNER_JOIN}
     WHERE p.id = ${sqlInt(id)}
  `);
  if (!row) throw new Error("PODCAST_GONE");
  return {
    isOwner: row["owner_user_id"] === qui.userId,
    inScope: qui.superAdmin || row["in_scope"] === true,
  };
}

export async function updatePodcastFields(
  sql: Sql,
  id: number,
  qui: Qui,
  data: PodcastEdit,
) {
  await ensureSchema(sql);
  const { isOwner, inScope } = await accessTo(sql, id, qui);
  const manager = qui.superAdmin || (qui.role === "coordinador" && inScope);
  if (!isOwner && !manager) throw new Error("EDIT_FORBIDDEN");
  await sql.unsafe(`
    UPDATE podcasts
       SET title = ${sqlText(data.title)}, "desc" = ${sqlText(data.desc)}, cat = ${sqlText(data.cat)}, tags = ${sqlTextArray(data.tags)}
     WHERE id = ${sqlInt(id)}
  `);
  return { ok: true };
}

/**
 * Esborra un pòdcast del tot (fitxa, àudio i caràtula). Ho pot fer qui l'ha
 * publicat i qui el pot revisar.
 */
export async function deletePodcastRow(sql: Sql, id: number, qui: Qui) {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const { isOwner, inScope } = await accessTo(sql, id, qui);
  if (!isOwner && !inScope) throw new Error("DELETE_FORBIDDEN");
  await sql
    .unsafe(`DELETE FROM podcast_plays WHERE podcast_id = ${sqlInt(id)}`)
    .catch(() => undefined);
  await sql.unsafe(`DELETE FROM podcasts WHERE id = ${sqlInt(id)}`);
  return { ok: true };
}

const STATUSES = ["pendent", "aprovat", "rebutjat"];

/** Aprovar, rebutjar, anotar o destacar: només el professorat de l'àmbit del pòdcast. */
export async function reviewPodcast(
  sql: Sql,
  id: number,
  qui: Qui,
  status: string,
  teacherNote: string | null,
  publishAt: string | null,
  featured?: boolean,
) {
  await ensureSchema(sql);
  if (qui.role !== "docent" && qui.role !== "coordinador" && !qui.superAdmin)
    throw new Error("REVIEW_FORBIDDEN");
  if (
    !STATUSES.includes(status) ||
    (publishAt !== null && Number.isNaN(Date.parse(publishAt)))
  )
    throw new Error("REVIEW_INVALID");
  const { inScope } = await accessTo(sql, id, qui);
  if (!inScope) throw new Error("REVIEW_FORBIDDEN");
  const featuredSet =
    featured === undefined ? "" : `featured = ${featured ? "TRUE" : "FALSE"},`;
  await sql.unsafe(`
    UPDATE podcasts
       SET ${featuredSet}
           status = ${sqlText(status)},
           teacher_note = ${sqlText(teacherNote)},
           publish_at = ${sqlText(publishAt)}::timestamptz
     WHERE id = ${sqlInt(id)}
  `);
  return { ok: true };
}

export interface PublicPodcast {
  podcast: PodcastRow;
  radioName: string | null;
  schoolSlug: string | null;
}

/** Pàgina pròpia d'un pòdcast (/podcast/$id): només si és públic. */
export async function getPublicPodcast(
  sql: Sql,
  id: number,
): Promise<PublicPodcast | null> {
  await ensureSchema(sql);
  await ensureClassesSchema(sql);
  const [row] = await sql.unsafe(`
    SELECT ${LIST_COLUMNS}, s.radio_name, s.slug AS school_slug FROM ${LIST_FROM}
    WHERE p.id = ${sqlInt(id)} AND ${PUBLIC_WHERE}
  `);
  if (!row) return null;
  const { radio_name, school_slug, ...podcast } = row as Record<
    string,
    unknown
  >;
  return {
    podcast: withoutPrivate(withMedia([podcast])[0]!),
    radioName: (radio_name as string | null) ?? null,
    schoolSlug: (school_slug as string | null) ?? null,
  };
}

/** Si qualsevol pot escoltar-lo sense sessió (el mateix criteri que /podcast/$id). */
export async function isPublicPodcast(sql: Sql, id: number): Promise<boolean> {
  const [row] = await sql.unsafe(
    `SELECT 1 FROM ${LIST_FROM} WHERE p.id = ${sqlInt(id)} AND ${PUBLIC_WHERE}`,
  );
  return !!row;
}

export async function getAudio(sql: Sql, id: number) {
  const [row] = await sql.unsafe(
    `SELECT audio_data, audio_mime, title FROM podcasts WHERE id = ${sqlInt(id)}`,
  );
  if (!row || !row["audio_data"]) return null;
  return {
    data: row["audio_data"] as Uint8Array,
    mime: (row["audio_mime"] as string) || "audio/mpeg",
    title: row["title"] as string,
  };
}

export async function getCover(sql: Sql, id: number) {
  const [row] = await sql.unsafe(
    `SELECT cover_data, cover_mime FROM podcasts WHERE id = ${sqlInt(id)}`,
  );
  if (!row || !row["cover_data"]) return null;
  return {
    data: row["cover_data"] as Uint8Array,
    mime: (row["cover_mime"] as string) || "image/jpeg",
  };
}
