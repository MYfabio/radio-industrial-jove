/**
 * Classes amb codi d'invitació. Cada alumne pertany, com a màxim, a una
 * classe (profiles.class_id); un docent pot crear-ne diverses. Si el docent
 * pertany a una escola, la classe queda vinculada a aquesta escola i pot
 * triar compartir els seus pòdcasts al mur de l'escola.
 */
import type { Sql } from "./podcasts.server";
import { sqlText, sqlInt, sqlBool } from "./sqlLiteral";

export interface ClassRow {
  id: number;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
  school_id: number | null;
  share_to_school: boolean;
  /** Si l'alumnat d'aquesta classe pot fer servir l'edició amb IA (Gemini). Ho decideix el docent. */
  ai_enabled: boolean;
}

const CLASS_COLUMNS = `id, name, invite_code, created_by, created_at, school_id, share_to_school, ai_enabled`;

export async function ensureClassesSchema(sql: Sql) {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS classes (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await sql.unsafe(
    `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS class_id INTEGER REFERENCES classes(id)`,
  );
  await sql.unsafe(
    `ALTER TABLE classes ADD COLUMN IF NOT EXISTS school_id INTEGER`,
  );
  await sql.unsafe(
    `ALTER TABLE classes ADD COLUMN IF NOT EXISTS share_to_school BOOLEAN NOT NULL DEFAULT FALSE`,
  );
  await sql.unsafe(
    `ALTER TABLE classes ADD COLUMN IF NOT EXISTS ai_enabled BOOLEAN NOT NULL DEFAULT TRUE`,
  );
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sense lletres/números que es confonen

function randomCode(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++)
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return out;
}

export async function createClass(
  sql: Sql,
  ownerId: string,
  name: string,
  schoolId: number | null,
  shareToSchool: boolean,
): Promise<ClassRow> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    try {
      const [row] = await sql.unsafe(`
        INSERT INTO classes (name, invite_code, created_by, school_id, share_to_school)
        VALUES (${sqlText(name)}, ${sqlText(code)}, ${sqlText(ownerId)}, ${sqlInt(schoolId)}, ${sqlBool(schoolId !== null && shareToSchool)})
        RETURNING ${CLASS_COLUMNS}
      `);
      return row as unknown as ClassRow;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes("invite_code")) throw err;
      // Codi duplicat (molt poc probable): torna-ho a provar amb un altre.
    }
  }
  throw new Error("CODE_UNIQUE");
}

export async function listClassesByOwner(
  sql: Sql,
  ownerId: string,
): Promise<ClassRow[]> {
  const rows = await sql.unsafe(`
    SELECT ${CLASS_COLUMNS}
      FROM classes
     WHERE created_by = ${sqlText(ownerId)}
     ORDER BY created_at DESC
  `);
  return rows as unknown as ClassRow[];
}

export async function listClassesBySchool(
  sql: Sql,
  schoolId: number,
): Promise<ClassRow[]> {
  const rows = await sql.unsafe(`
    SELECT ${CLASS_COLUMNS}
      FROM classes
     WHERE school_id = ${sqlInt(schoolId)}
     ORDER BY created_at DESC
  `);
  return rows as unknown as ClassRow[];
}

export async function joinClassByCode(
  sql: Sql,
  userId: string,
  code: string,
): Promise<ClassRow | null> {
  const [cls] = await sql.unsafe(`
    SELECT ${CLASS_COLUMNS}
      FROM classes
     WHERE invite_code = ${sqlText(code.trim().toUpperCase())}
  `);
  if (!cls) return null;
  await addMember(sql, (cls as unknown as ClassRow).id, userId);
  return cls as unknown as ClassRow;
}

/** Afegeix l'alumne a la classe (pot ser de diverses) i la deixa com a classe activa. */
export async function addMember(sql: Sql, classId: number, userId: string) {
  await sql.unsafe(`
    INSERT INTO class_members (class_id, auth_user_id)
    VALUES (${sqlInt(classId)}, ${sqlText(userId)})
    ON CONFLICT DO NOTHING
  `);
  await sql.unsafe(
    `UPDATE profiles SET class_id = ${sqlInt(classId)} WHERE auth_user_id = ${sqlText(userId)}`,
  );
}

/** Totes les classes de què és membre aquest usuari (la seva classe i els subgrups). */
export async function listMembershipsForUser(
  sql: Sql,
  userId: string,
): Promise<ClassRow[]> {
  const rows = await sql.unsafe(`
    SELECT ${CLASS_COLUMNS.split(", ")
      .map((c) => `c.${c}`)
      .join(", ")}
      FROM classes c
      JOIN class_members m ON m.class_id = c.id
     WHERE m.auth_user_id = ${sqlText(userId)}
     UNION
    SELECT ${CLASS_COLUMNS.split(", ")
      .map((c) => `c.${c}`)
      .join(", ")}
      FROM classes c
      JOIN profiles p ON p.class_id = c.id
     WHERE p.auth_user_id = ${sqlText(userId)}
     ORDER BY created_at DESC
  `);
  return rows as unknown as ClassRow[];
}

/** Tria quina de les seves classes és l'activa (on van els pòdcasts que publiqui). */
export async function setActiveClass(
  sql: Sql,
  userId: string,
  classId: number,
): Promise<boolean> {
  const [member] = await sql.unsafe(`
    SELECT 1 FROM class_members WHERE class_id = ${sqlInt(classId)} AND auth_user_id = ${sqlText(userId)}
    UNION SELECT 1 FROM profiles WHERE class_id = ${sqlInt(classId)} AND auth_user_id = ${sqlText(userId)}
  `);
  if (!member) return false;
  await sql.unsafe(
    `UPDATE profiles SET class_id = ${sqlInt(classId)} WHERE auth_user_id = ${sqlText(userId)}`,
  );
  return true;
}

/** Nombre de pòdcasts vinculats a una classe (per no esborrar-ne cap que en tingui). */
export async function countPodcastsForClass(
  sql: Sql,
  classId: number,
): Promise<number> {
  const [row] = await sql.unsafe(
    `SELECT COUNT(*)::int AS n FROM podcasts WHERE class_id = ${sqlInt(classId)}`,
  );
  return (row?.["n"] as number) ?? 0;
}

/**
 * Treu un alumne d'una classe (per exemple, si hi ha entrat per error).
 * No esborra el seu compte ni els seus pòdcasts: només el desvincula i
 * esborra els seus resultats de qüestionari d'aquesta classe. Si era la seva
 * classe activa, passa a una altra de les seves (o a cap).
 * Retorna false si no era alumne d'aquesta classe.
 */
export async function removeStudentFromClass(
  sql: Sql,
  classId: number,
  userId: string,
): Promise<boolean> {
  const [member] = await sql.unsafe(`
    SELECT 1 FROM profiles p
     WHERE p.auth_user_id = ${sqlText(userId)}
       AND p.role = 'alumne'
       AND (p.class_id = ${sqlInt(classId)}
            OR EXISTS (SELECT 1 FROM class_members m
                        WHERE m.class_id = ${sqlInt(classId)}
                          AND m.auth_user_id = p.auth_user_id))
  `);
  if (!member) return false;
  const { ensureQuizSchema } = await import("./quiz.server");
  await ensureQuizSchema(sql);
  await sql.unsafe(
    `DELETE FROM quiz_results WHERE class_id = ${sqlInt(classId)} AND auth_user_id = ${sqlText(userId)}`,
  );
  await sql.unsafe(
    `DELETE FROM class_members WHERE class_id = ${sqlInt(classId)} AND auth_user_id = ${sqlText(userId)}`,
  );
  await sql.unsafe(`
    UPDATE profiles
       SET class_id = (SELECT m.class_id FROM class_members m
                        WHERE m.auth_user_id = ${sqlText(userId)}
                        ORDER BY m.class_id DESC LIMIT 1)
     WHERE auth_user_id = ${sqlText(userId)} AND class_id = ${sqlInt(classId)}
  `);
  return true;
}

/** Activa o desactiva que els pòdcasts aprovats d'una classe surtin al mur de l'escola. */
export async function setClassSharing(
  sql: Sql,
  classId: number,
  share: boolean,
) {
  await sql.unsafe(
    `UPDATE classes SET share_to_school = ${sqlBool(share)} WHERE id = ${sqlInt(classId)} AND school_id IS NOT NULL`,
  );
}

/** Activa o desactiva l'edició amb IA per a l'alumnat d'una classe. */
export async function setClassAi(sql: Sql, classId: number, enabled: boolean) {
  await sql.unsafe(
    `UPDATE classes SET ai_enabled = ${sqlBool(enabled)} WHERE id = ${sqlInt(classId)}`,
  );
}

/** Cert si és un alumne i el docent de la seva classe activa ha desactivat la IA. */
export async function isAiOffForUser(
  sql: Sql,
  userId: string,
): Promise<boolean> {
  const [row] = await sql.unsafe(`
    SELECT 1 FROM profiles p
      JOIN classes c ON c.id = p.class_id
     WHERE p.auth_user_id = ${sqlText(userId)}
       AND p.role = 'alumne'
       AND c.ai_enabled = FALSE
  `);
  return !!row;
}

export async function deleteClass(sql: Sql, classId: number) {
  const { ensureQuizSchema, deleteClassQuizResults } = await import("./quiz.server");
  await ensureQuizSchema(sql);
  await deleteClassQuizResults(sql, classId);
  await sql.unsafe(
    `UPDATE profiles SET class_id = NULL WHERE class_id = ${sqlInt(classId)}`,
  );
  await sql.unsafe(
    `DELETE FROM class_members WHERE class_id = ${sqlInt(classId)}`,
  );
  await sql.unsafe(
    `UPDATE school_invites SET class_id = NULL WHERE class_id = ${sqlInt(classId)}`,
  );
  await sql.unsafe(`DELETE FROM classes WHERE id = ${sqlInt(classId)}`);
}

/** Troba (o crea, en nom del coordinador) la classe d'una escola amb aquest nom: per a la importació. */
export async function findOrCreateClassByName(
  sql: Sql,
  schoolId: number,
  name: string,
  ownerId: string,
): Promise<ClassRow> {
  const [existing] = await sql.unsafe(`
    SELECT ${CLASS_COLUMNS} FROM classes
     WHERE school_id = ${sqlInt(schoolId)} AND lower(name) = ${sqlText(name.toLowerCase())}
     ORDER BY created_at ASC LIMIT 1
  `);
  if (existing) return existing as unknown as ClassRow;
  return createClass(sql, ownerId, name, schoolId, false);
}

export async function countMembersByClass(
  sql: Sql,
  schoolId: number,
): Promise<Record<number, number>> {
  const rows = await sql.unsafe(`
    SELECT c.id, COUNT(DISTINCT u.auth_user_id)::int AS n
      FROM classes c
      LEFT JOIN (
        SELECT class_id, auth_user_id FROM class_members
        UNION
        SELECT class_id, auth_user_id FROM profiles WHERE class_id IS NOT NULL
      ) u ON u.class_id = c.id
     WHERE c.school_id = ${sqlInt(schoolId)}
     GROUP BY c.id
  `);
  const out: Record<number, number> = {};
  for (const r of rows) out[r["id"] as number] = r["n"] as number;
  return out;
}

export async function getClassById(
  sql: Sql,
  id: number,
): Promise<ClassRow | null> {
  const [row] = await sql.unsafe(
    `SELECT ${CLASS_COLUMNS} FROM classes WHERE id = ${sqlInt(id)}`,
  );
  return (row as unknown as ClassRow) ?? null;
}

export async function getClassByInviteCode(
  sql: Sql,
  code: string,
): Promise<ClassRow | null> {
  const [row] = await sql.unsafe(
    `SELECT ${CLASS_COLUMNS} FROM classes WHERE invite_code = ${sqlText(code.trim().toUpperCase())}`,
  );
  return (row as unknown as ClassRow) ?? null;
}
