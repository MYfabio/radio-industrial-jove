import { createFileRoute } from "@tanstack/react-router";
import { avisarFallada, dinsDelLimit, motiuDeExcepcio, motiuDeResposta } from "../../lib/iaFallades.server";
import { registrarTokens } from "../../lib/iaTokens.server";

/** Àudio màxim que s'envia a la IA (un pòdcast escolar en WAV de pocs minuts). */
const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
const TEMPS_MAXIM_MS = Number(process.env["AI_EDIT_TIMEOUT_MS"]) || 120_000;

/**
 * Edición con IA: Gemini escucha directamente el audio (transcripción +
 * edición en una sola llamada) y genera título, resumen, capítulos y
 * consejos de montaje para el pódcast del alumno.
 */
export interface AiEditResult {
  transcript: string;
  titulo: string;
  resumen: string;
  capitulos: { tiempo: string; titulo: string }[];
  consejos: string[];
}

const promptFor = (noVoiceTitle: string, writeIn: string) => `Ets un editor de pòdcast escolar. Escolta l'àudio adjunt (una gravació feta per un alumne) i respon NOMÉS amb un JSON amb aquest format exacte:
{"transcript": string, "titulo": string, "resumen": string, "capitulos": [{"tiempo": "mm:ss", "titulo": string}], "consejos": [string]}

- "transcript": transcripció completa i fidel del que se sent a l'àudio.
- "titulo": un títol curt i atractiu per al pòdcast.
- "resumen": 2 o 3 frases que resumeixin el contingut.
- "capitulos": marquen les parts del programa (màxim 5), amb el temps aproximat on comencen.
- "consejos": exactament 3 recomanacions senzilles i motivadores per millorar la pròxima gravació, en llenguatge clar per a alumnes.

Si no se sent cap veu a l'àudio, retorna transcript buit, titulo "${noVoiceTitle}", un resumen explicant-ho, capitulos buit, i consejos amb suggeriments per gravar millor (parlar més a prop del micròfon, gravar en un lloc silenciós, fer una prova curta abans).

${writeIn}`;

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return Buffer.from(buffer).toString("base64");
}

/** Missatges (i llengua de sortida de la IA) en la llengua de qui fa la petició. */
async function msg(key: keyof typeof import("../../lib/i18n/messages/serverPodcasts").serverPodcastsMessages, params?: Record<string, string | number>) {
  const { st } = await import("../../lib/i18n/server");
  const { serverPodcastsMessages } = await import("../../lib/i18n/messages/serverPodcasts");
  return st(serverPodcastsMessages, key, params);
}

/**
 * Si qui demana l'edició és un alumne i el seu docent ha desactivat la IA a la
 * classe, l'àudio no surt cap a Google. Davant del dubte (sessió que no es pot
 * comprovar, base de dades que no respon) tampoc s'envia.
 */
async function permisIa(request: Request): Promise<"si" | "no" | "dubte"> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return "si";
  const { sessioDe } = await import("../../lib/sessio.server");
  const { userId } = await sessioDe(authHeader);
  if (!userId) return "dubte";
  const { getSql } = await import("../../lib/podcasts.server");
  const { ensureSettingsSchema } = await import("../../lib/settings.server");
  const { ensureClassesSchema, isAiOffForUser } = await import("../../lib/classes.server");
  let sql: ReturnType<typeof getSql> | null = null;
  try {
    sql = getSql();
    await ensureSettingsSchema(sql);
    await ensureClassesSchema(sql);
    return (await isAiOffForUser(sql, userId)) ? "no" : "si";
  } catch {
    console.error("No s'ha pogut comprovar si la classe té la IA activada");
    return "dubte";
  } finally {
    await sql?.end();
  }
}

export const Route = createFileRoute("/api/ai-edit")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["GEMINI_API_KEY"];
        if (!key) return new Response("Falta GEMINI_API_KEY", { status: 500 });
        const model = process.env["GEMINI_MODEL"] || "gemini-flash-latest";

        // Sense sessió obligatòria (el plató funciona sense entrar): límit per connexió.
        // L'adreça que posa el proxy de Railway (la darrera de x-forwarded-for); la primera la pot inventar qui crida.
        const ip = request.headers.get("x-real-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "sense-ip";
        if (!dinsDelLimit(ip)) return new Response("límit", { status: 429 });

        const permis = await permisIa(request);
        if (permis === "no") return new Response("ia desactivada", { status: 403 });
        if (permis === "dubte") return new Response("sessió", { status: 401 });

        const form = await request.formData();
        const file = form.get("audio");
        if (!(file instanceof File)) {
          return new Response(await msg("aiMissingAudio"), { status: 400 });
        }
        if (file.size > MAX_AUDIO_BYTES) return new Response("massa gran", { status: 413 });

        const audioBase64 = await fileToBase64(file);
        const mimeType = file.type || "audio/webm";
        const prompt = promptFor(await msg("aiNoVoiceTitle"), await msg("aiWriteIn"));

        let geminiRes: Response;
        try {
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            // La clau a la capçalera, no a l'adreça: així no queda als registres.
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            signal: AbortSignal.timeout(TEMPS_MAXIM_MS),
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inline_data: { mime_type: mimeType, data: audioBase64 } },
                  ],
                },
              ],
              generationConfig: { responseMimeType: "application/json" },
            }),
          },
        );
        } catch (e) {
          avisarFallada(motiuDeExcepcio(e), model);
          return new Response("temps", { status: 504 });
        }

        if (!geminiRes.ok) {
          const body = await geminiRes.text();
          console.error(`Edició IA amb Gemini ha fallat [${geminiRes.status}]`);
          const motiu = motiuDeResposta(geminiRes.status, body);
          avisarFallada(motiu, model);
          // 402 = s'ha acabat la quota (el plató diu que tornin a provar-ho més endavant); 429 = esperar un minut.
          if (motiu === "cupo-dia") return new Response("quota", { status: 402 });
          return new Response(String(geminiRes.status), { status: geminiRes.status === 429 ? 429 : 502 });
        }

        const data = (await geminiRes.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
          usageMetadata?: { promptTokenCount?: number; cachedContentTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
        };
        registrarTokens(model, data.usageMetadata);
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
        if (raw === "{}" || !raw.trim()) avisarFallada("buida", model);

        let parsed: Partial<AiEditResult> = {};
        try {
          parsed = JSON.parse(raw.replace(/^```json\s*|```$/g, "").trim());
        } catch {
          avisarFallada("format", model);
          parsed = {};
        }

        return Response.json({
          transcript: parsed.transcript ?? "",
          titulo: parsed.titulo ?? (await msg("aiDefaultTitle")),
          resumen: parsed.resumen ?? "",
          capitulos: Array.isArray(parsed.capitulos) ? parsed.capitulos.slice(0, 5) : [],
          consejos: Array.isArray(parsed.consejos) ? parsed.consejos.slice(0, 3) : [],
        } satisfies AiEditResult);
      },
    },
  },
});
