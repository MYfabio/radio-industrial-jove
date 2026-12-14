/**
 * Assistent «Detectar els cascos»: obre tots els micros alhora i demana a
 * cada persona que parli pel seu casc. El micro que sona clarament més fort
 * que els altres és el d'aquella persona. Així ningú ha de triar res en una
 * llista de noms estranys. Si no el detecta, es pot tocar la barra que es
 * mou per triar-lo a mà.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Mic, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudioAudio } from "@/components/StudioMixer";
import { useT } from "@/lib/i18n";
import { headsetWizardMessages as m } from "@/lib/i18n/messages/headsetWizard";

/** Nivell mínim de veu (dBFS) perquè compti. */
const MIN_DB = -45;
/** Quant més fort que el segon ha de sonar el guanyador (dB). */
const MARGIN_DB = 8;
/** Temps de veu clara necessari per donar-lo per bo (ms). */
const HOLD_MS = 600;
const TICK_MS = 50;
/** Si no detecta res en aquest temps, surt l'ajuda. */
const HELP_AFTER_MS = 12000;
const MAX_HEADSETS = 4;

interface Probe {
  deviceId: string;
  label: string;
  stream: MediaStream;
  analyser: AnalyserNode;
  buf: Float32Array<ArrayBuffer>;
  db: number;
}

type Phase = "closed" | "loading" | "intro" | "listen" | "done";

export function HeadsetWizard({
  audio,
  disabled,
}: {
  audio: StudioAudio;
  disabled?: boolean;
}) {
  const t = useT(m);
  const [phase, setPhase] = useState<Phase>("closed");
  const [found, setFound] = useState<MediaDeviceInfo[]>([]);
  const [count, setCount] = useState(2);
  const [step, setStep] = useState(0);
  const [assigned, setAssigned] = useState<
    { deviceId: string; label: string }[]
  >([]);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [showHelp, setShowHelp] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const [justFound, setJustFound] = useState<string | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const probesRef = useRef<Probe[]>([]);
  const timerRef = useRef<number | null>(null);
  const assignedRef = useRef(assigned);
  assignedRef.current = assigned;
  const stepRef = useRef(step);
  stepRef.current = step;
  const countRef = useRef(count);
  countRef.current = count;
  const leaderRef = useRef<{ id: string; ms: number }>({ id: "", ms: 0 });
  const waitedRef = useRef(0);
  const pausedRef = useRef(false);

  const stopProbes = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    probesRef.current.forEach((p) =>
      p.stream.getTracks().forEach((tr) => tr.stop()),
    );
    probesRef.current = [];
    void ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
  }, []);

  useEffect(() => stopProbes, [stopProbes]);

  const names = useCallback(
    (d: { deviceId: string; label: string }, i: number) =>
      d.label || t("deviceN", { n: i + 1 }),
    [t],
  );

  /** Pas 1: permís i llista de micros connectats. */
  const start = useCallback(async () => {
    setPhase("loading");
    const devs = await audio.refreshDevices(true);
    setFound(devs);
    setCount(
      Math.max(
        1,
        Math.min(
          MAX_HEADSETS,
          devs.length,
          Math.max(2, audio.settings.mics.length),
        ),
      ),
    );
    setPhase("intro");
  }, [audio]);

  // Mentre es mira la llista, si s'endolla o desendolla un casc, s'actualitza.
  useEffect(() => {
    if (phase !== "intro" || !navigator.mediaDevices) return;
    const onChange = () => {
      void audio.refreshDevices(false).then(setFound);
    };
    navigator.mediaDevices.addEventListener("devicechange", onChange);
    return () =>
      navigator.mediaDevices.removeEventListener("devicechange", onChange);
  }, [phase, audio]);

  const accept = useCallback(
    (probe: { deviceId: string; label: string }) => {
      if (pausedRef.current) return;
      if (assignedRef.current.some((a) => a.deviceId === probe.deviceId))
        return;
      const next = [
        ...assignedRef.current,
        { deviceId: probe.deviceId, label: probe.label },
      ];
      assignedRef.current = next;
      setAssigned(next);
      setJustFound(probe.deviceId);
      setShowHelp(false);
      leaderRef.current = { id: "", ms: 0 };
      waitedRef.current = 0;
      pausedRef.current = true;
      // Una pausa curta perquè es vegi el ✓ abans de passar al següent.
      window.setTimeout(() => {
        pausedRef.current = false;
        setJustFound(null);
        if (next.length >= countRef.current) {
          stopProbes();
          setPhase("done");
        } else {
          setStep(next.length);
        }
      }, 1200);
    },
    [stopProbes],
  );

  /** Mesura cada micro i decideix si un sona clarament més fort que els altres. */
  const tick = useCallback(() => {
    const probes = probesRef.current;
    const next: Record<string, number> = {};
    probes.forEach((p) => {
      p.analyser.getFloatTimeDomainData(p.buf);
      let sum = 0;
      for (let i = 0; i < p.buf.length; i++) sum += p.buf[i]! * p.buf[i]!;
      const rms = Math.sqrt(sum / p.buf.length);
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;
      // Puja ràpid i baixa a poc a poc, com un vúmetre.
      p.db = db > p.db ? db : p.db * 0.9 + db * 0.1;
      next[p.deviceId] = p.db;
    });
    setLevels(next);
    if (pausedRef.current) return;

    waitedRef.current += TICK_MS;
    if (waitedRef.current > HELP_AFTER_MS) setShowHelp(true);

    const taken = new Set(assignedRef.current.map((a) => a.deviceId));
    const free = probes
      .filter((p) => !taken.has(p.deviceId))
      .sort((a, b) => b.db - a.db);
    const top = free[0];
    if (!top) return;
    const second = free[1]?.db ?? -100;
    const clear = top.db > MIN_DB && top.db - second >= MARGIN_DB;
    const lead = leaderRef.current;
    if (!clear) {
      lead.ms = Math.max(0, lead.ms - TICK_MS);
      return;
    }
    if (lead.id !== top.deviceId) {
      leaderRef.current = { id: top.deviceId, ms: TICK_MS };
      return;
    }
    lead.ms += TICK_MS;
    if (lead.ms >= HOLD_MS) accept(top);
  }, [accept]);

  /** Pas 2: obre tots els micros alhora (sense processament) i escolta. */
  const listen = useCallback(async () => {
    setPhase("loading");
    stopProbes();
    setAssigned([]);
    assignedRef.current = [];
    setStep(0);
    setShowHelp(false);
    setFailed([]);
    leaderRef.current = { id: "", ms: 0 };
    waitedRef.current = 0;
    pausedRef.current = false;
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const bad: string[] = [];
    for (const d of found) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: d.deviceId },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        probesRef.current.push({
          deviceId: d.deviceId,
          label: d.label,
          stream,
          analyser,
          buf: new Float32Array(analyser.fftSize),
          db: -100,
        });
      } catch {
        bad.push(d.deviceId);
      }
    }
    setFailed(bad);
    void ctx.resume();
    timerRef.current = window.setInterval(tick, TICK_MS);
    setPhase("listen");
  }, [found, stopProbes, tick]);

  const cancel = useCallback(() => {
    stopProbes();
    setPhase("closed");
  }, [stopProbes]);

  const save = useCallback(() => {
    audio.setMicDevices(assigned);
    setPhase("closed");
  }, [assigned, audio]);

  if (phase === "closed") {
    return (
      <div className="rounded-xl border border-accent/40 bg-accent/10 p-3">
        <p className="text-sm font-semibold">{t("cta")}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{t("ctaHint")}</p>
        <Button
          size="sm"
          className="mt-2"
          onClick={() => void start()}
          disabled={disabled}
        >
          <Wand2 className="size-4" /> {t("start")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border-2 border-accent bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-bold">{t("title")}</p>
        <button
          onClick={cancel}
          aria-label={t("cancel")}
          title={t("cancel")}
          className="rounded-full p-1 text-muted-foreground hover:bg-secondary"
        >
          <X className="size-4" />
        </button>
      </div>

      {phase === "loading" && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {t("loading")}
        </p>
      )}

      {phase === "intro" && (
        <>
          <p className="text-sm">{t("foundN", { n: found.length })}</p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {found.map((d, i) => (
              <li key={d.deviceId} className="flex items-center gap-1.5">
                <Mic className="size-3.5" /> {names(d, i)}
              </li>
            ))}
          </ul>
          {found.length < 2 && (
            <p className="rounded-lg bg-amber-500/10 p-2 text-xs text-amber-600 dark:text-amber-300">
              {t("tooFew")}
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">{t("plugTips")}</p>
          {found.length >= 1 && (
            <>
              <p className="text-sm font-semibold">{t("howMany")}</p>
              <div className="flex flex-wrap gap-2">
                {Array.from(
                  { length: Math.min(MAX_HEADSETS, found.length) },
                  (_, i) => i + 1,
                ).map((n) => (
                  <Button
                    key={n}
                    size="sm"
                    variant={count === n ? "default" : "secondary"}
                    onClick={() => setCount(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
              <Button onClick={() => void listen()}>{t("go")}</Button>
            </>
          )}
        </>
      )}

      {phase === "listen" && (
        <>
          <p className="rounded-xl bg-accent/15 p-3 text-center text-lg font-bold">
            {justFound
              ? t("gotIt", { n: assigned.length })
              : t("speak", { n: step + 1 })}
          </p>
          {!justFound && (
            <p className="text-center text-xs text-muted-foreground">
              {t("speakHint")}
            </p>
          )}
          <ul className="space-y-1.5">
            {probesRef.current.map((p, i) => {
              const db = levels[p.deviceId] ?? -100;
              const pct = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
              const owner = assigned.findIndex(
                (a) => a.deviceId === p.deviceId,
              );
              return (
                <li key={p.deviceId}>
                  <button
                    type="button"
                    disabled={owner >= 0 || !!justFound}
                    onClick={() => accept(p)}
                    title={t("pickManual")}
                    className="w-full rounded-lg border border-border p-2 text-left text-xs hover:border-accent disabled:cursor-default disabled:hover:border-border"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate">{names(p, i)}</span>
                      {owner >= 0 && (
                        <span className="flex shrink-0 items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <Check className="size-3.5" />
                          {t("headsetN", { n: owner + 1 })}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-secondary">
                      <span
                        className="block h-full rounded-full bg-accent transition-[width] duration-75"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {failed.length > 0 && (
            <p className="text-[11px] text-destructive-foreground">
              {t("someFailed", { n: failed.length })}
            </p>
          )}
          {showHelp && (
            <p className="rounded-lg bg-amber-500/10 p-2 text-xs text-amber-600 dark:text-amber-300">
              {t("help")}
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">
            {t("pickManualHint")}
          </p>
        </>
      )}

      {phase === "done" && (
        <>
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            {t("doneTitle")}
          </p>
          <ul className="space-y-1 text-xs">
            {assigned.map((a, i) => (
              <li key={a.deviceId} className="flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <strong>{t("headsetN", { n: i + 1 })}:</strong>{" "}
                {a.label || t("deviceN", { n: i + 1 })}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save}>{t("save")}</Button>
            <Button variant="secondary" onClick={() => void listen()}>
              {t("again")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
