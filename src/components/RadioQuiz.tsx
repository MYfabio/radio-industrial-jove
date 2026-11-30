/** Qüestionari de vocabulari: es mostra la definició i cal triar la paraula. */
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/auth";
import { useLang, useT } from "@/lib/i18n";
import { coneixMessages as m } from "@/lib/i18n/messages/coneix";
import { saveQuizResultFn } from "@/lib/quiz.functions";
import { QUIZ_LENGTH, RADIO_TERMS, type RadioTerm } from "@/lib/radioTerms";

interface Question {
  term: RadioTerm;
  options: RadioTerm[];
}

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function buildQuestions(): Question[] {
  return shuffle(RADIO_TERMS)
    .slice(0, QUIZ_LENGTH)
    .map((term) => ({
      term,
      options: shuffle([term, ...shuffle(RADIO_TERMS.filter((t) => t.id !== term.id)).slice(0, 3)]),
    }));
}

export function RadioQuiz() {
  const t = useT(m);
  const { lang } = useLang();
  const { user } = useAuth();
  const save = useServerFn(saveQuizResultFn);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");

  const start = () => {
    setQuestions(buildQuestions());
    setChosen({});
    setDone(false);
    setSaveState("idle");
  };

  const send = async () => {
    if (!questions || !user) return;
    setSaveState("idle");
    try {
      await save({
        data: {
          answers: questions.map((q) => ({ termId: q.term.id, chosenId: chosen[q.term.id] ?? "" })),
        },
      });
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  };

  const wrong = questions?.filter((q) => chosen[q.term.id] !== q.term.id) ?? [];
  const button =
    "rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50";

  return (
    <section id="questionari" className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">{t("quizTitle")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("quizIntro", { n: QUIZ_LENGTH })}</p>
      <p className="text-sm text-muted-foreground">{user ? t("quizSaved") : t("quizAnon")}</p>

      {!questions && (
        <button type="button" onClick={start} className={`mt-4 ${button}`}>
          {t("start")}
        </button>
      )}

      {questions && !done && (
        <>
          <ol className="mt-4 space-y-4">
            {questions.map((q, i) => (
              <li key={q.term.id}>
                <fieldset>
                  <legend className="text-sm font-semibold">
                    {i + 1}. {t("question")} «{q.term.def[lang]}»
                  </legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {q.options.map((o) => (
                      <label
                        key={o.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                          chosen[q.term.id] === o.id ? "border-primary bg-primary/10" : "border-border"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.term.id}
                          checked={chosen[q.term.id] === o.id}
                          onChange={() => setChosen((c) => ({ ...c, [q.term.id]: o.id }))}
                        />
                        {o.name[lang]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={Object.keys(chosen).length < questions.length}
            onClick={() => {
              setDone(true);
              void send();
            }}
            className={`mt-4 ${button}`}
          >
            {t("check")}
          </button>
        </>
      )}

      {questions && done && (
        <div className="mt-4 space-y-2 text-sm" role="status">
          <p className="text-base font-bold">
            {t("score", { score: questions.length - wrong.length, total: questions.length })}
          </p>
          {wrong.length > 0 && (
            <>
              <p>{t("review")}</p>
              <ul className="list-inside list-disc">
                {wrong.map((q) => (
                  <li key={q.term.id}>
                    <strong>{q.term.name[lang]}</strong>: {q.term.def[lang]}
                  </li>
                ))}
              </ul>
            </>
          )}
          {saveState === "saved" && <p className="text-muted-foreground">{t("saved")}</p>}
          {saveState === "error" && (
            <p className="text-destructive">
              {t("notSaved")}{" "}
              <button type="button" onClick={() => void send()} className="font-semibold underline">
                {t("retrySave")}
              </button>
            </p>
          )}
          <button type="button" onClick={start} className={button}>
            {t("again")}
          </button>
        </div>
      )}
    </section>
  );
}
