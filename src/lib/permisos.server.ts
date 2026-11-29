/**
 * Qui pot veure i tocar cada pòdcast. Una sola definició per al panell del
 * mestre, la revisió, l'edició, l'esborrat i els preferits.
 */
import type { Sql } from "./podcasts.server";
import type { Role } from "./settings.server";
import { sqlText, sqlInt } from "./sqlLiteral";

export interface Qui {
  userId: string;
  role: Role;
  schoolId: number | null;
  superAdmin: boolean;
}

/** Perfil de qui fa la petició, llegit sempre de la base (mai del client). */
export async function quiEs(
  sql: Sql,
  context: { userId: string; claims: Record<string, unknown> },
): Promise<Qui> {
  const { ensureSettingsSchema, getOrCreateProfile } =
    await import("./settings.server");
  const { ensureSchoolsSchema } = await import("./schools.server");
  const { ensureClassesSchema } = await import("./classes.server");
  await ensureSettingsSchema(sql);
  await ensureSchoolsSchema(sql);
  await ensureClassesSchema(sql);
  const email = (context.claims["email"] as string | undefined) ?? "";
  const profile = await getOrCreateProfile(sql, context.userId, email);
  return {
    userId: context.userId,
    role: profile.role,
    schoolId: profile.school_id,
    superAdmin: profile.is_super_admin,
  };
}

/**
 * Condició SQL "aquest pòdcast és a l'àmbit docent d'aquesta persona".
 * Necessita els àlies p (podcasts), c (classes) i o (perfil de qui el va
 * publicar).
 *
 * - Sense classe: de qualsevol docent si s'ha publicat sense compte o per algú
 *   sense escola; si qui el va publicar és d'una escola, només dels d'aquella.
 * - Amb classe: qui l'ha creada, i el coordinador de l'escola de la classe.
 */
export function ambitDocentSql(qui: Qui): string {
  if (qui.role !== "docent" && qui.role !== "coordinador") return "FALSE";
  const mySchool =
    qui.schoolId === null ? "" : ` OR o.school_id = ${sqlInt(qui.schoolId)}`;
  const parts = [
    qui.superAdmin
      ? `p.class_id IS NULL`
      : `(p.class_id IS NULL AND (o.school_id IS NULL${mySchool}))`,
    `c.created_by = ${sqlText(qui.userId)}`,
  ];
  if (qui.role === "coordinador" && qui.schoolId !== null)
    parts.push(`c.school_id = ${sqlInt(qui.schoolId)}`);
  return `(${parts.join(" OR ")})`;
}

export const OWNER_JOIN = `LEFT JOIN profiles o ON o.auth_user_id = p.owner_user_id`;
