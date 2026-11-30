/** Resultats del qüestionari de vocabulari. Un registre per intent. */
import type { Sql } from "./podcasts.server";
import { sqlInt, sqlText, sqlTextArray } from "./sqlLiteral";

export interface QuizResultRow {
  id: number;
  name: string;
  email: string;
  role: string;
  class_name: string | null;
  score: number;
  total: number;
  wrong: string[];
  created_at: string;
}

export async function ensureQuizSchema(sql: Sql) {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS quiz_results (
      id SERIAL PRIMARY KEY,
      auth_user_id TEXT NOT NULL,
      class_id INTEGER,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      wrong TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

export async function saveQuizResult(
  sql: Sql,
  r: { userId: string; classId: number | null; score: number; total: number; wrong: string[] },
) {
  await sql.unsafe(`
    INSERT INTO quiz_results (auth_user_id, class_id, score, total, wrong)
    VALUES (${sqlText(r.userId)}, ${sqlInt(r.classId)}, ${sqlInt(r.score)}, ${sqlInt(r.total)}, ${sqlTextArray(r.wrong)})
  `);
}

/** Els intents de la classe (si se n'indica una) més els propis de qui consulta. */
export async function listQuizResults(
  sql: Sql,
  classId: number | null,
  ownUserId: string,
): Promise<QuizResultRow[]> {
  const rows = await sql.unsafe(`
    SELECT q.id, COALESCE(p.display_name, p.email) AS name, p.email, p.role,
           c.name AS class_name, q.score, q.total, q.wrong, q.created_at
      FROM quiz_results q
      JOIN profiles p ON p.auth_user_id = q.auth_user_id
      LEFT JOIN classes c ON c.id = q.class_id
     WHERE q.auth_user_id = ${sqlText(ownUserId)}
        ${classId === null ? "" : `OR q.class_id = ${sqlInt(classId)}`}
     ORDER BY q.created_at DESC
  `);
  return rows as unknown as QuizResultRow[];
}

export async function deleteClassQuizResults(sql: Sql, classId: number) {
  await sql.unsafe(`DELETE FROM quiz_results WHERE class_id = ${sqlInt(classId)}`);
}
