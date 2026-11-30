import { useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Music, Volume2 } from "lucide-react";
import { AuthButton } from "@/components/AuthButton";
import { LangToggle } from "@/components/LangToggle";
import { Logo } from "@/components/Logo";
import { RadioQuiz } from "@/components/RadioQuiz";
import { ThemeToggle } from "@/components/ThemeToggle";
import { langFromMatches, localeOf, tr, useLang, useT } from "@/lib/i18n";
import { coneixMessages as m } from "@/lib/i18n/messages/coneix";
import { RADIO_TERMS, type TermGroup } from "@/lib/radioTerms";
import { SITE_NAME } from "@/lib/siteConfig";
import { playEffect, type EffectId } from "@/lib/soundEffects";

export const Route = createFileRoute("/coneix")({
  head: ({ matches }) => {
    const lang = langFromMatches(matches);
    return {
      meta: [
        { title: `${tr(lang, m, "title")} — ${SITE_NAME}` },
        { name: "description", content: tr(lang, m, "intro") },
      ],
    };
  },
  component: KnowRadioPage,
});

const GROUPS: TermGroup[] = ["sons", "estudi", "programa"];

const EXTRAS = [
  { title: "rolesTitle", items: ["role1", "role2", "role3"] },
  { title: "gesturesTitle", items: ["gesture1", "gesture2", "gesture3"] },
  { title: "tipsTitle", items: ["tip1", "tip2", "tip3"] },
] as const;

function KnowRadioPage() {
  const t = useT(m);
  const { lang } = useLang();
  const audio = useRef<AudioContext | null>(null);

  // Veu del navegador: gratuïta i sense passar pel nostre servidor.
  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = localeOf(lang);
    window.speechSynthesis.speak(utterance);
  };

  const example = (id: EffectId) => {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    playEffect(audio.current, id, [audio.current.destination]);
  };

  const chip =
    "inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold hover:bg-secondary";

  return (
    <main className="studio-bg min-h-screen px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <header className="flex flex-wrap items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
            <Logo className="size-10" animated={false} />
            <span className="text-lg font-bold tracking-tight">{SITE_NAME}</span>
          </Link>
          <span className="ml-auto flex items-center gap-2">
            <LangToggle />
            <ThemeToggle />
            <AuthButton />
          </span>
        </header>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
          <a href="#questionari" className="mt-2 inline-block text-sm font-semibold text-accent hover:underline">
            {t("quizTitle")} ↓
          </a>
        </div>

        {GROUPS.map((group) => (
          <section key={group}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent">{t(group)}</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              {RADIO_TERMS.filter((term) => term.group === group).map((term) => (
                <div key={term.id} className="rounded-2xl border border-border bg-card p-4">
                  <dt className="font-bold">{term.name[lang]}</dt>
                  <dd className="mt-1 text-sm text-muted-foreground">{term.def[lang]}</dd>
                  <dd className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => speak(`${term.name[lang]}. ${term.def[lang]}`)}
                      className={chip}
                    >
                      <Volume2 className="size-3.5" /> {t("listen")}
                    </button>
                    {term.effect && (
                      <button type="button" onClick={() => example(term.effect!)} className={chip}>
                        <Music className="size-3.5" /> {t("example")}
                      </button>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <div className="grid gap-3 sm:grid-cols-3">
          {EXTRAS.map((box) => (
            <section key={box.title} className="rounded-2xl border border-border bg-card p-4">
              <h2 className="font-bold">{t(box.title)}</h2>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {box.items.map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <RadioQuiz />
      </div>
    </main>
  );
}
