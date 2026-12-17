/**
 * Qui hi ha darrere d'una capçalera Authorization. No falla mai: si la sessió
 * no hi és o no es pot comprovar, torna userId null.
 */
import { createClient } from "@supabase/supabase-js";

export interface Sessio {
  userId: string | null;
  email: string | null;
}

export async function sessioDe(
  authHeader: string | null | undefined,
): Promise<Sessio> {
  const empty: Sessio = { userId: null, email: null };

  const SUPABASE_URL = process.env["SUPABASE_URL"];
  const SUPABASE_PUBLISHABLE_KEY = process.env["SUPABASE_PUBLISHABLE_KEY"];

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !authHeader?.startsWith("Bearer ")) {
    return empty;
  }

  const token = authHeader.replace("Bearer ", "");
  if (token.split(".").length !== 3) return empty;

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await supabase.auth.getClaims(token);
    if (!data?.claims?.sub) return empty;
    return { userId: data.claims.sub, email: data.claims.email ?? null };
  } catch {
    return empty;
  }
}
