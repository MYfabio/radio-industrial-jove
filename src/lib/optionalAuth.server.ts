/**
 * Igual que auth-middleware.ts, però no falla si no hi ha sessió: cal per a
 * rutes públiques (com el mur) que canvien de comportament si l'usuari ha
 * iniciat sessió amb el compte de Google del centre.
 */
import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { sessioDe, type Sessio } from "./sessio.server";

export type OptionalAuthContext = Sessio;

export const optionalSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const context: OptionalAuthContext = await sessioDe(
      getRequest()?.headers?.get("authorization"),
    );
    return next({ context });
  },
);
