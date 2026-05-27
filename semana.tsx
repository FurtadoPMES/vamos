import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { AppShell } from "@/components/mentor/AppShell";
import { useAppState } from "@/lib/mentor/store";
import { daysUntil, generateSchedule } from "@/lib/mentor/schedule";
import { CalendarDays, Flame, Target, TrendingUp, BookOpen, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard · Mentor PMES" }] }),
});

function Dashboard() {
  const { state } = useAppState();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state.onboarding) navigate({ to: "/onboarding" });
  }, [state.onboarding, navigate]);

  const stats = useMemo(() => {
    const all = state.disciplines.flatMap((d) => d.topics);
    const total = all.length;
    const estudado = all.filter((t) => t.status !== "nunca").length;
    const dominados = all.filter((t) => t.status === "domino").length;
    const revisados = all.filter((t) => t.status === "revisado" || t.status === "domino").length;
    const nextReview = all.filter((t) => t.nextReview && new Date(t.nextReview + "T00:00:00") <= new Date()).length;
    const totalQuestions = state.sessions.reduce((sum, s) => sum + s.questions, 0);
    const totalCorrect = state.sessions.reduce((sum, s) => sum + s.correct, 0);
    const totalHours = state.sessions.reduce((sum, s) => sum + s.durationMin, 0) / 60;
    const accuracy = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    return {
      total,
      estudado,
      dominados,
      revisados,
      totalQuestions,
      totalCorrect,
      totalHours,
      accuracy,
      nextReview,
      pctEstudado: total ? Math.round((estudado / total) * 100) : 0,
      pctDomino: total ? Math.round((dominados / total) * 100) : 0,
    };
  }, [state.disciplines, state.sessions]);

  const onboarding = state.onboarding;
  const dleft = onboarding ? daysUntil(onboarding.examDate) : 0;
  const todaySchedule = useMemo(() => {
    if (!onboarding) return null;
    return generateSchedule(onboarding, state.disciplines, 1)[0];
  }, [onboarding, state.disciplines]);
  const topDisciplines = useMemo(() => {
    return state.disciplines
      .map((d) => {
        const sessions = state.sessions.filter((s) => s.disciplineId === d.id);
        const time = sessions.reduce((sum, s) => sum + s.durationMin, 0) / 60;
        const questions = sessions.reduce((sum, s) => sum + s.questions, 0);
        return { name: d.name, color: d.color, time, questions };
      })
      .sort((a, b) => b.time - a.time)
      .slice(0, 3);
  }, [state.disciplines, state.sessions]);

  if (!onboarding) return null;

  return (
    <AppShell>
      <div className="px-6 lg:px-10 py-8 max-w-7xl mx-auto">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-primary mb-1.5">
              Operação em andamento
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Bom dia, futuro soldado.</h1>
            <p className="text-muted-foreground mt-1">
              Foco total. Cada hora conta na conquista da farda.
            </p>
          </div>
          <div
            className="rounded-md border border-primary/30 bg-card px-5 py-3 text-right"
            style={{ boxShadow: "var(--shadow-gold)" }}
          >
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Dias até a prova
            </div>
            <div className="text-3xl font-bold text-primary tabular-nums">{dleft}</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
          <StatCard icon={<BookOpen className="h-4 w-4" />} label="Tópicos totais" value={stats.total} />
          <StatCard
            icon={<TrendingUp className="h-4 w-4" />}
            label="Estudados"
            value={`${stats.estudado}`}
            sub={`${stats.pctEstudado}% do edital`}
          />
          <StatCard
            icon={<Flame className="h-4 w-4" />}
            label="Revisados"
            value={stats.revisados}
          />
          <StatCard
            icon={<Target className="h-4 w-4" />}
            label="Dominados"
            value={stats.dominados}
            sub={`${stats.pctDomino}% domínio total`}
            highlight
          />
          <StatCard icon={<Clock className="h-4 w-4" />} label="Horas estudadas" value={`${stats.totalHours.toFixed(1)}h`} />
          <StatCard icon={<BookOpen className="h-4 w-4" />} label="Questões respondidas" value={stats.totalQuestions} sub={`${stats.accuracy}% acerto`} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-lg border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <h2 className="font-semibold">Missão de hoje</h2>
              </div>
              <Link to="/cronograma">
                <Button variant="outline" size="sm">
                  Ver cronograma completo
                </Button>
              </Link>
            </div>
            <div className="p-5">
              {!todaySchedule || todaySchedule.blocks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Sem blocos programados para hoje ({todaySchedule?.label}). Aproveite para
                  descansar ou ajustar suas horas.
                </p>
              ) : (
                <div className="space-y-2">
                  {todaySchedule.blocks.map((b, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-md border border-border bg-background/40 px-4 py-3"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="text-xs tabular-nums text-muted-foreground flex items-center gap-1 shrink-0">
                          <Clock className="h-3 w-3" />
                          {b.startTime}–{b.endTime}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {b.disciplineName} · {b.questions} questões
                          </div>
                          <div className="font-medium truncate">{b.topicName}</div>
                        </div>
                      </div>
                      <span
                        className={
                          b.kind === "novo"
                            ? "text-[10px] uppercase tracking-widest px-2 py-1 rounded bg-primary/15 text-primary border border-primary/30 shrink-0"
                            : "text-[10px] uppercase tracking-widest px-2 py-1 rounded bg-accent/15 text-accent border border-accent/30 shrink-0"
                        }
                      >
                        {b.kind === "novo" ? "Novo" : "Revisão"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 space-y-5">
            <div>
              <h2 className="font-semibold">Progresso por disciplina</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Selecione o foco e acompanhe o que já foi ativado no ciclo.
              </p>
            </div>
            <div className="space-y-4">
              {state.disciplines.map((d) => {
                const total = d.topics.length;
                const done = d.topics.filter((t) => t.status !== "nunca").length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                return (
                  <div key={d.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{d.name}</span>
                      <span className="text-muted-foreground tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
                Próximas revisões urgentes
              </div>
              <div className="text-sm font-medium">{stats.nextReview} tópicos estão prontos para revisão.</div>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                Top disciplinas por tempo
              </div>
              <div className="space-y-2">
                {topDisciplines.map((d) => (
                  <div key={d.name} className="text-sm">
                    <div className="flex justify-between mb-1">
                      <span>{d.name}</span>
                      <span className="text-muted-foreground tabular-nums">{d.time.toFixed(1)}h</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full"
                        style={{ width: `${Math.min(100, (d.time / Math.max(1, topDisciplines[0]?.time ?? 1)) * 100)}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className="rounded-lg border border-border bg-card p-5"
      style={highlight ? { boxShadow: "var(--shadow-gold)", borderColor: "oklch(0.78 0.135 80 / 0.4)" } : undefined}
    >
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-widest">
        {icon}
        {label}
      </div>
      <div className="mt-3 text-3xl font-bold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}