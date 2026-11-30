/**
 * Tokens d'IA gastats per hora i model (taula ia_tokens_hora a la base de
 * pòdcasts de Railway), per a l'informe d'activitat d'aulaia.cat. Només xifres.
 * La connexió no admet paràmetres (pooler): valors escapats amb sqlLiteral.
 */
import { getSql, type Sql } from "./podcasts.server";
import { sqlInt, sqlText } from "./sqlLiteral";

let esquema: Promise<unknown> | null = null;

export function ensureIaTokensSchema(sql: Sql): Promise<unknown> {
  esquema ??= sql.unsafe(`
    CREATE TABLE IF NOT EXISTS ia_tokens_hora (
      hora TIMESTAMPTZ NOT NULL,
      domini TEXT NOT NULL DEFAULT 'altres',
      model TEXT NOT NULL,
      entrada BIGINT NOT NULL DEFAULT 0,
      sortida BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (hora, domini, model)
    )`).catch((e) => { esquema = null; throw e; });
  return esquema;
}

/** Suma els tokens d'una resposta de Gemini a l'hora en curs. No llança mai ni fa esperar. */
export function registrarTokens(
  model: string,
  us: { promptTokenCount?: number; cachedContentTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined,
): void {
  if (!us || !model) return;
  const entrada = Math.max(0, Math.round((us.promptTokenCount ?? 0) - (us.cachedContentTokenCount ?? 0)));
  const sortida = Math.max(0, Math.round((us.candidatesTokenCount ?? 0) + (us.thoughtsTokenCount ?? 0)));
  if (!entrada && !sortida) return;
  void (async () => {
    const sql = getSql();
    try {
      await ensureIaTokensSchema(sql);
      await sql.unsafe(
        `INSERT INTO ia_tokens_hora (hora, domini, model, entrada, sortida)
         VALUES (date_trunc('hour', now()), 'altres', ${sqlText(model.slice(0, 80))}, ${sqlInt(entrada)}, ${sqlInt(sortida)})
         ON CONFLICT (hora, domini, model) DO UPDATE SET entrada = ia_tokens_hora.entrada + EXCLUDED.entrada, sortida = ia_tokens_hora.sortida + EXCLUDED.sortida`,
      );
    } catch {
      /* es perd aquesta xifra i prou */
    } finally {
      await sql.end({ timeout: 5 }).catch(() => undefined);
    }
  })();
}
