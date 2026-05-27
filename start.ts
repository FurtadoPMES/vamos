import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/mentor/AppShell";
import { useAppState } from "@/lib/mentor/store";
import { generateSchedule, type StudyBlock } from "@/lib/mentor/schedule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Play, Pause, RotateCcw, CheckCircle2, Clock, Target, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hoje")({
  component: HojePage,
  head: () => ({ meta: [{ title: "Hoje · Mentor PMES OS" }] }),
});

function HojePage() {
  const { state, recordSession } = useAppState();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state.onboarding) navigate({ to: "/onboarding" });
  }, [state.onboarding, navigate]);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const day = useMemo(() => {
    if (!state.onboarding) return null;
    return generateSchedule(state.onboarding, state.disciplines, 1)[0];
  }, [state.onboarding, state.disciplines]);

  // Sessões registradas hoje
  const todaySessions = useMemo(
    () => state.sessions.filter((s) => s.date.slice(0, 10) === today),
    [state.sessions, today],
  );
  const completed = new Set(todaySessions.map((s) => s.topicId + "-" + s.kind));

  const horasLiquidas = useMemo(
    () => todaySessions.reduce((sum, s) => sum + s.durationMin, 0) / 60,
    [todaySessions],
  );
  const totalQuestoes = todaySessions.reduce((sum, s) => sum + s.questions, 0);
  const totalAcertos = todaySessions.reduce((sum, s) => sum + s.correct, 0);
  const taxa = totalQuestoes > 0 ? Math.round((totalAcertos / totalQuestoes) * 100) : 0;

  const blocks = day?.blocks ?? [];
  const concluidos = blocks.filter((b) => completed.has(b.topicId + "-" + b.kind)).length;
  const pct = blocks.length ? Math.round((concluidos / blocks.length) * 100) : 0;

  // Cronômetro
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // segundos
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [activeBlock, setActiveBlock] = useState<StudyBlock | null>(null);

  useEffect(() => {
    if (running) {
      tickRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else if (tickRef.current) {
      clearInterval(tickRef.current);
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running]);

  const startBlock = (b: StudyBlock) => {
    setActiveBlock(b);
    setElapsed(0);
    setRunning(true);
  };

  // Modal de conclusão
  const [finishingBlock, setFinishingBlock] = useState<StudyBlock | null>(null);
  const [form, setForm] = useState({ questions: 0, correct: 0, difficulty: 3, energy: 3 });

  const openFinish = (b: StudyBlock) => {
    setFinishingBlock(b);
    setForm({ questions: b.questions || 0, correct: 0, difficulty: 3, energy: 3 });
  };

  const confirmFinish = () => {
    if (!finishingBlock) return;
    const durationMin = activeBlock?.topicId === finishingBlock.topicId && elapsed > 0
      ? Math.max(1, Math.round(elapsed / 60))
      : finishingBlock.durationMin;
    recordSession({
      disciplineId: finishingBlock.disciplineId,
      topicId: finishingBlock.topicId,
      kind: finishingBlock.kind,
      durationMin,
      questions: Math.max(0, Math.min(500, form.questions)),
      correct: Math.max(0, Math.min(form.questions, form.correct)),
      difficulty: form.difficulty,
      energy: form.energy,
    });
    if (activeBlock?.topicId === finishingBlock.topicId) {
      setRunning(false);
      setElapsed(0);
      setActiveBlock(null);
    }
    setFinishingBlock(null);
  };

  if (!state.onboarding) return null;

  return (
    <AppShell>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-primary mb-1.5">
              Tela de operação · Hoje
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{day?.label || "Dia"}</h1>
            <p className="text-muted-foreground mt-1">
              Foco no que está na frente. Conclua bloco a bloco.
            </p>
          </div>
          <div
            className="rounded-md border border-primary/30 bg-card px-5 py-3 text-right"
            style={{ boxShadow: "var(--shadow-gold)" }}
          >
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Concluído
            </div>
            <div className="text-3xl font-bold text-primary tabular-nums">{pct}%</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Metric icon={<Clock className="h-4 w-4" />} label="Horas líquidas" value={horasLiquidas.toFixed(1)} sub={`Meta ${day?.goalHours ?? 0}h`} />
          <Metric icon={<Target className="h-4 w-4" />} label="Questões" value={totalQuestoes} />
          <Metric icon={<Flame className="h-4 w-4" />} label="Acertos" value={`${totalAcertos}`} sub={`${taxa}% taxa`} />
          <Metric icon={<CheckCircle2 className="h-4 w-4" />} label="Blocos" value={`${concluidos}/${blocks.length}`} />
        </div>

        {/* Cronômetro */}
        <div className="rounded-lg border border-border bg-card p-5 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Cronômetro
              </div>
              <div className="text-4xl font-bold tabular-nums mt-1">
                {formatTime(elapsed)}
              </div>
              {activeBlock && (
                <div className="text-xs text-muted-foreground mt-1">
                  {activeBlock.disciplineName} · {activeBlock.topicName}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setRunning((r) => !r)}>
                {running ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                {running ? "Pausar" : "Iniciar"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setRunning(false);
                  setElapsed(0);
                  setActiveBlock(null);
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" /> Zerar
              </Button>
            </div>
          </div>
        </div>

        {/* Blocos */}
        <div className="space-y-3">
          {blocks.length === 0 && (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Sem blocos programados para hoje. Aproveite o descanso.
            </div>
          )}
          {blocks.map((b) => {
            const done = completed.has(b.topicId + "-" + b.kind);
            const active = activeBlock?.topicId === b.topicId && activeBlock?.kind === b.kind;
            return (
              <div
                key={`${b.topicId}-${b.kind}`}
                className={cn(
                  "rounded-lg border bg-card p-4 flex flex-wrap items-center gap-4 transition-all",
                  done && "opacity-60",
                  active && "border-primary shadow-[var(--shadow-gold)]",
                  !done && !active && "border-border",
                )}
              >
                <div className="text-sm tabular-nums text-muted-foreground w-24 shrink-0">
                  {b.startTime}–{b.endTime}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {b.disciplineName}
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded border",
                        b.kind === "novo"
                          ? "bg-primary/15 text-primary border-primary/30"
                          : "bg-accent/15 text-accent border-accent/30",
                      )}
                    >
                      {b.kind === "novo" ? "Novo" : "Revisão"}
                    </span>
                    {b.redacao && (
                      <span className="px-1.5 py-0.5 rounded border bg-destructive/15 text-destructive border-destructive/30">
                        Redação
                      </span>
                    )}
                  </div>
                  <div className="font-medium truncate mt-0.5">{b.topicName}</div>
                  <div className="text-xs text-muted-foreground">
                    {b.durationMin}min · {b.questions} questões · {b.flashcards} flashcards
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {!done && (
                    <Button variant="outline" size="sm" onClick={() => startBlock(b)}>
                      <Play className="h-3.5 w-3.5 mr-1" /> Iniciar
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => openFinish(b)}
                    disabled={done}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    {done ? "Concluído" : "Concluir"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Dialog open={!!finishingBlock} onOpenChange={(o) => !o && setFinishingBlock(null)}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Registrar sessão</DialogTitle>
            <p className="text-xs text-muted-foreground">
              {finishingBlock?.disciplineName} · {finishingBlock?.topicName}
            </p>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-2">
              <Label>Questões</Label>
              <Input
                type="number"
                min={0}
                max={500}
                value={form.questions}
                onChange={(e) =>
                  setForm({ ...form, questions: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Acertos</Label>
              <Input
                type="number"
                min={0}
                max={form.questions}
                value={form.correct}
                onChange={(e) =>
                  setForm({ ...form, correct: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
            <div className="space-y-2 col-span-1">
              <Label>Dificuldade percebida</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setForm({ ...form, difficulty: n })}
                    className={cn(
                      "h-9 flex-1 rounded border text-sm tabular-nums",
                      form.difficulty === n
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border text-muted-foreground hover:border-primary/50",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2 col-span-1">
              <Label>Energia</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setForm({ ...form, energy: n })}
                    className={cn(
                      "h-9 flex-1 rounded border text-sm tabular-nums",
                      form.energy === n
                        ? "bg-accent text-accent-foreground border-accent"
                        : "border-border text-muted-foreground hover:border-accent/50",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFinishingBlock(null)}>
              Cancelar
            </Button>
            <Button
              onClick={confirmFinish}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Salvar sessão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function Metric({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-widest">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

function formatTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}