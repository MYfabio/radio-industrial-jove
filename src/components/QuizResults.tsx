/** Panell docent: resultats del qüestionari, descàrrega per a Excel i esborrat. */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Trash2 } from "lucide-react";
import { fetchMyClasses } from "@/lib/classes.functions";
import { localeOf, useLang, useT } from "@/lib/i18n";
import { coneixMessages as m } from "@/lib/i18n/messages/coneix";
import { deleteQuizResultsFn, fetchQuizResultsFn } from "@/lib/quiz.functions";
import { resultsCsv } from "@/lib/quizCsv";
import { RADIO_TERMS } from "@/lib/radioTerms";

export function QuizResults() {
  const t = useT(m);
  const { lang } = useLang();
  const qc = useQueryClient();
  const listClasses = useServerFn(fetchMyClasses);
  const fetchResults = useServerFn(fetchQuizResultsFn);
  const remove = useServerFn(deleteQuizResultsFn);
  const [selected, setSelected] = useState<number | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const { data: classes } = useQuery({
    queryKey: ["classes", "meves"],
    queryFn: () => listClasses({}),
  });
  const classId = selected === undefined ? (classes?.[0]?.id ?? null) : selected;
  const results = useQuery({
    queryKey: ["quiz-results", classId],
    queryFn: () => fetchResults({ data: { classId } }),
    enabled: !!classes,
  });
  const rows = results.data ?? [];

  const wordNames = (ids: string[]) =>
    ids.map((id) => RADIO_TERMS.find((term) => term.id === id)?.name[lang] ?? id).join(", ");
  const date = (value: string) => new Date(value).toLocaleString(localeOf(lang));

  const download = () => {
    const columns = ["colName", "colEmail", "colRole", "colClass", "colScore", "colTotal", "colWrong", "colDate"] as const;
    const csv = resultsCsv([
      columns.map((key) => t(key)),
      ...rows.map((r) => [
        r.name,
        r.email,
        r.role,
        r.class_name ?? "",
        r.score,
        r.total,
        wordNames(r.wrong),
        date(r.created_at),
      ]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `questionari-radio-${classId ?? "meus"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clear = async () => {
    if (classId === null || !window.confirm(t("confirmClear"))) return;
    setError(null);
    try {
      await remove({ data: { classId } });
      await qc.invalidateQueries({ queryKey: ["quiz-results"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const chip =
    "inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-50";
  const shownError = error ?? results.error?.message;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">
        {t("panelIntro")}{" "}
        <Link to="/coneix" hash="questionari" className="font-semibold text-accent hover:underline">
          {t("openQuiz")}
        </Link>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          {t("classLabel")}
          <select
            value={classId ?? ""}
            onChange={(e) => setSelected(e.target.value === "" ? null : Number(e.target.value))}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-foreground"
          >
            {(classes ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="">{t("noClass")}</option>
          </select>
        </label>
        <button type="button" onClick={download} disabled={rows.length === 0} className={chip}>
          <Download className="size-4" /> {t("download")}
        </button>
        {classId !== null && (
          <button
            type="button"
            onClick={() => void clear()}
            disabled={!rows.some((r) => r.class_name !== null)}
            className={chip}
          >
            <Trash2 className="size-4" /> {t("clear")}
          </button>
        )}
      </div>
      {shownError && <p className="text-sm text-destructive">{shownError}</p>}
      {results.isLoading && <p className="text-sm text-muted-foreground">{t("loading")}</p>}
      {results.data && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="py-1 pr-3">{t("colName")}</th>
                <th className="py-1 pr-3">{t("colScore")}</th>
                <th className="py-1 pr-3">{t("colWrong")}</th>
                <th className="py-1">{t("colDate")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="py-1 pr-3">{r.name}</td>
                  <td className="py-1 pr-3">
                    {r.score}/{r.total}
                  </td>
                  <td className="py-1 pr-3">{wordNames(r.wrong)}</td>
                  <td className="py-1">{date(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
