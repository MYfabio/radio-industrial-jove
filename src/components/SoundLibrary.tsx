/**
 * Biblioteca de sons personal ("El meu espai"): pujar, escoltar, canviar el
 * nom o el tipus i esborrar, amb l'espai ocupat a la vista.
 */
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Pencil, Play, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteButton } from "@/components/DeleteButton";
import { useAuth } from "@/lib/auth";
import { localeOf, useLang, useT } from "@/lib/i18n";
import { espaiMessages } from "@/lib/i18n/messages/espai";
import { sonsMessages as m } from "@/lib/i18n/messages/sons";
import {
  LIMIT_PARAMS,
  MAX_LIBRARY_BYTES,
  MAX_SOUNDS,
  MAX_SOUND_NAME,
  formatMb,
  soundUsage,
} from "@/lib/soundLimits";
import {
  deleteSoundFn,
  fetchSoundDataFn,
  fetchSounds,
  updateSoundFn,
} from "@/lib/sounds.functions";
import type { SoundKind, SoundRow } from "@/lib/sounds.server";
import { uploadSounds } from "@/lib/uploadSounds";

const KINDS: SoundKind[] = ["efecte", "musica"];

function chip(active: boolean) {
  return `rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
    active
      ? "border-accent bg-accent/20 text-accent"
      : "border-border bg-card text-muted-foreground hover:bg-secondary"
  }`;
}

function KindPicker({
  value,
  onChange,
}: {
  value: SoundKind;
  onChange: (kind: SoundKind) => void;
}) {
  const t = useT(m);
  return (
    <div className="flex flex-wrap gap-2">
      {KINDS.map((kind) => (
        <button
          key={kind}
          type="button"
          onClick={() => onChange(kind)}
          aria-pressed={value === kind}
          className={chip(value === kind)}
        >
          {kind === "musica" ? "🎵" : "🔊"}{" "}
          {t(kind === "musica" ? "bgMusic" : "effect")}
        </button>
      ))}
    </div>
  );
}

function SoundCard({ s, onChanged }: { s: SoundRow; onChanged: () => void }) {
  const del = useServerFn(deleteSoundFn);
  const update = useServerFn(updateSoundFn);
  const fetchData = useServerFn(fetchSoundDataFn);
  const t = useT(espaiMessages);
  const ts = useT(m);
  const { lang } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(s.name);
  const [kind, setKind] = useState<SoundKind>(s.kind);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  // L'àudio no es baixa fins que es demana: la llista pot tenir molts sons.
  const listen = async () => {
    setBusy(true);
    setError(null);
    try {
      const { dataBase64 } = await fetchData({ data: { id: s.id } });
      const bytes = Uint8Array.from(atob(dataBase64), (c) => c.charCodeAt(0));
      setUrl(URL.createObjectURL(new Blob([bytes], { type: s.mime })));
    } catch {
      setError(t("playFailed"));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await update({ data: { id: s.id, name, kind } });
      setEditing(false);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    setName(s.name);
    setKind(s.kind);
    setError(null);
    setEditing(true);
  };

  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start gap-3">
        <span
          className="flex size-14 items-center justify-center rounded-xl bg-primary/15 text-2xl"
          aria-hidden="true"
        >
          {s.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-bold">{s.name}</h3>
          <p className="text-sm text-muted-foreground">
            {ts(s.kind === "musica" ? "bgMusic" : "effect")} ·{" "}
            {formatMb(s.bytes, localeOf(lang))} MB
          </p>
        </div>
      </div>
      {url && <audio controls autoPlay src={url} className="mt-3 w-full" />}
      {editing ? (
        <div className="mt-3 space-y-2">
          <Input
            value={name}
            maxLength={MAX_SOUND_NAME}
            aria-label={ts("nameLabel")}
            onChange={(e) => setName(e.target.value)}
          />
          <KindPicker value={kind} onChange={setKind} />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => void save()}
              disabled={busy || !name.trim()}
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}{" "}
              {t("save")}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditing(false)}
              disabled={busy}
            >
              <X className="size-4" /> {t("cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!url && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void listen()}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Play className="size-4" />
              )}{" "}
              {t("listen")}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={startEdit}>
            <Pencil className="size-4" /> {t("edit")}
          </Button>
          <DeleteButton
            onDelete={async () => {
              await del({ data: { id: s.id } });
              onChanged();
            }}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </article>
  );
}

export function SoundLibrary() {
  const { user } = useAuth();
  const t = useT(m);
  const { lang } = useLang();
  const qc = useQueryClient();
  const list = useServerFn(fetchSounds);
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<SoundKind>("efecte");
  const [filter, setFilter] = useState<SoundKind | "tots">("tots");
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // La clau porta l'usuari: en un ordinador compartit no han de quedar a la
  // vista els sons de qui hi havia abans.
  const { data, isLoading, isError } = useQuery({
    queryKey: ["espai", "sounds", user?.id],
    queryFn: () => list({}),
    enabled: !!user,
  });
  const refresh = () =>
    void qc.invalidateQueries({ queryKey: ["espai", "sounds"] });

  const sounds = data ?? [];
  const usage = soundUsage(sounds);
  const full = usage.count >= MAX_SOUNDS || usage.bytes >= MAX_LIBRARY_BYTES;
  const percent = Math.min(
    100,
    Math.round(
      Math.max(usage.count / MAX_SOUNDS, usage.bytes / MAX_LIBRARY_BYTES) * 100,
    ),
  );
  const shown = sounds.filter((s) => filter === "tots" || s.kind === filter);

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setDone(null);
    setError(null);
    try {
      const { added, rejected } = await uploadSounds(files, kind, usage, lang);
      if (added > 0) setDone(t("uploaded", { count: added }));
      if (rejected.length > 0)
        setError(t("rejected", { list: rejected.join(", ") }));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
      refresh();
    }
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
        {data && (
          <div>
            <p className="text-sm font-semibold">
              {t("usage", {
                count: usage.count,
                used: formatMb(usage.bytes, localeOf(lang)),
                ...LIMIT_PARAMS,
              })}
            </p>
            <div
              role="progressbar"
              aria-label={t("usageLabel")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className={`h-full ${full ? "bg-destructive" : "bg-accent"}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}
        <p className="text-sm font-semibold">{t("uploadAs")}</p>
        <KindPicker value={kind} onChange={setKind} />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => input.current?.click()}
            disabled={!data || uploading || full}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}{" "}
            {t(uploading ? "uploading" : "upload")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t("limits", LIMIT_PARAMS)}
          </span>
          <input
            ref={input}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => void upload(Array.from(e.target.files ?? []))}
          />
        </div>
        {full && (
          <p className="text-sm text-destructive">
            {t(
              usage.count >= MAX_SOUNDS ? "tooMany" : "libraryFull",
              LIMIT_PARAMS,
            )}
          </p>
        )}
        {done && (
          <p role="status" className="text-sm font-semibold text-accent">
            {done}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>

      {isLoading && <Loader2 className="size-5 animate-spin" />}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          {t("loadFailed")}
        </p>
      )}
      {sounds.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(["tots", ...KINDS] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={chip(filter === f)}
            >
              {t(
                f === "tots"
                  ? "filterAll"
                  : f === "musica"
                    ? "music"
                    : "effects",
              )}{" "}
              (
              {f === "tots"
                ? sounds.length
                : sounds.filter((s) => s.kind === f).length}
              )
            </button>
          ))}
        </div>
      )}
      {data && shown.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">
          {t("empty")}
        </p>
      )}
      {shown.map((s) => (
        <SoundCard key={s.id} s={s} onChanged={refresh} />
      ))}
    </div>
  );
}
