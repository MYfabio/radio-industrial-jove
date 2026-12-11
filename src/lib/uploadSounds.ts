/** Puja fitxers a la biblioteca de sons. El fan servir l'estudi i "El meu espai". */
import { randomEmoji } from "./customSounds";
import { tr, type Lang } from "./i18n";
import { sonsMessages as m } from "./i18n/messages/sons";
import { blobToBase64 } from "./publishPodcast";
import {
  LIMIT_PARAMS,
  MAX_SOUND_NAME,
  soundLimitHit,
  type SoundUsage,
} from "./soundLimits";
import { uploadSoundFn } from "./sounds.functions";
import type { SoundKind } from "./sounds.server";

export async function uploadSounds(
  files: File[],
  kind: SoundKind,
  usage: SoundUsage,
  lang: Lang,
): Promise<{ added: number; rejected: string[] }> {
  const now = { ...usage };
  const rejected: string[] = [];
  let added = 0;
  for (const file of files) {
    const reject = (why: string) => rejected.push(`${file.name} (${why})`);
    const isAudio =
      file.type.startsWith("audio/") ||
      /\.(mp3|wav|m4a|ogg|aac|webm|flac)$/i.test(file.name);
    if (!isAudio) {
      reject(tr(lang, m, "notAudio"));
      continue;
    }
    // S'avisa abans de pujar; qui ho fa complir de debò és el servidor.
    const limit = soundLimitHit(now, file.size);
    if (limit) {
      reject(tr(lang, m, limit, LIMIT_PARAMS));
      continue;
    }
    try {
      const sound = await uploadSoundFn({
        data: {
          name:
            file.name
              .replace(/\.[^.]+$/, "")
              .slice(0, MAX_SOUND_NAME)
              .trim() || tr(lang, m, "defaultName"),
          emoji: kind === "musica" ? "🎵" : randomEmoji(),
          kind,
          dataBase64: await blobToBase64(file),
        },
      });
      added += 1;
      now.count += 1;
      now.bytes += sound.bytes;
    } catch (e) {
      reject(
        e instanceof Error && e.message
          ? e.message
          : tr(lang, m, "uploadFailed"),
      );
    }
  }
  return { added, rejected };
}
