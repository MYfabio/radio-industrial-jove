import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { describePgError } from "./pgError";
import { QUIZ_LENGTH, RADIO_TERMS } from "./radioTerms";
import type { QuizResultRow } from "./quiz.server";
import type { Sql } from "./podcasts.server";

export type { QuizResultRow };

export interface QuizAnswer {
  termId: string;
  chosenId: string;
}

async function msg(key: keyof typeof import("./i18n/messages/server").serverMessages) {
  const { st } = await import("./i18n/server");
  const { serverMessages } = await import("./i18n/messages/server");
  return st(serverMessages, key);
}

async function prepare(sql: Sql, userId: string, email: string) {
  const { ensureSettingsSchema, getOrCreateProfile } = await import("./settings.server");
  const { ensureSchoolsSchema } = await import("./schools.server");
  const { ensureClassesSchema } = await import("./classes.server");
  const { ensureQuizSchema } = await import("./quiz.server");
  await ensureSettingsSchema(sql);
  await ensureSchoolsSchema(sql);
  await ensureClassesSchema(sql);
  await ensureQuizSchema(sql);
  return getOrCreateProfile(sql, userId, email);
}

/** Només qui ha creat la classe, el coordinador del seu centre o el super admin. */
async function assertCanManage(
  sql: Sql,
  classId: number,
  userId: string,
  email: string,
  profile: { role: string; school_id: number | null },
) {
  const { getClassById } = await import("./classes.server");
  const { isSuperAdminEmail } = await import("./settings.server");
  const cls = await getClassById(sql, classId);
  if (!cls) throw new Error(await msg("classCodeUnknown"));
  const isCoordinator =
    profile.role === "coordinador" &&
    profile.school_id !== null &&
    cls.school_id === profile.school_id;
  const isOwner = cls.created_by === userId && profile.role !== "alumne";
  if (!isOwner && !isCoordinator && !isSuperAdminEmail(email))
    throw new Error(await msg("classNotYours"));
}

/** Corregeix al servidor i desa l'intent a la classe activa de qui respon. */
export const saveQuizResultFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { answers: QuizAnswer[] }) => input)
  .handler(async ({ context, data }) => {
    const known = new Set(RADIO_TERMS.map((t) => t.id));
    const answers = Array.isArray(data.answers) ? data.answers : [];
    const asked = new Set(answers.map((a) => a.termId));
    if (
      answers.length !== QUIZ_LENGTH ||
      asked.size !== QUIZ_LENGTH ||
      answers.some((a) => !known.has(a.termId))
    )
      throw new Error("Invalid quiz");
    const wrong = answers.filter((a) => a.chosenId !== a.termId).map((a) => a.termId);

    const { getSql } = await import("./podcasts.server");
    const { saveQuizResult } = await import("./quiz.server");
    const sql = getSql();
    try {
      const email = (context.claims["email"] as string | undefined) ?? "";
      const profile = await prepare(sql, context.userId, email);
      await saveQuizResult(sql, {
        userId: context.userId,
        classId: profile.class_id,
        score: QUIZ_LENGTH - wrong.length,
        total: QUIZ_LENGTH,
        wrong,
      });
      return { ok: true };
    } catch (err) {
      throw new Error(describePgError(err));
    } finally {
      await sql.end();
    }
  });

export const fetchQuizResultsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { classId: number | null }) => input)
  .handler(async ({ context, data }): Promise<QuizResultRow[]> => {
    const { getSql } = await import("./podcasts.server");
    const { listQuizResults } = await import("./quiz.server");
    const sql = getSql();
    try {
      const email = (context.claims["email"] as string | undefined) ?? "";
      const profile = await prepare(sql, context.userId, email);
      if (data.classId !== null)
        await assertCanManage(sql, data.classId, context.userId, email, profile);
      return await listQuizResults(sql, data.classId, context.userId);
    } catch (err) {
      throw new Error(describePgError(err));
    } finally {
      await sql.end();
    }
  });

export const deleteQuizResultsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { classId: number }) => input)
  .handler(async ({ context, data }) => {
    const { getSql } = await import("./podcasts.server");
    const { deleteClassQuizResults } = await import("./quiz.server");
    const sql = getSql();
    try {
      const email = (context.claims["email"] as string | undefined) ?? "";
      const profile = await prepare(sql, context.userId, email);
      await assertCanManage(sql, data.classId, context.userId, email, profile);
      await deleteClassQuizResults(sql, data.classId);
      return { ok: true };
    } catch (err) {
      throw new Error(describePgError(err));
    } finally {
      await sql.end();
    }
  });
