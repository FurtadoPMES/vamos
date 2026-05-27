import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { AppShell } from "@/components/mentor/AppShell";
import { useAppState } from "@/lib/mentor/store";
import { daysUntil, generateSchedule } from "@/lib/mentor/schedule";
import { Button } from "@/components/ui/button";
import { CalendarDays, Clock, Target, Shield } from "lucide-react";

export const Route = createFileRoute("/ate-prova")({
  component: AteProvaPage,
  head: () => ({ meta: [{ title: "Até a prova · Mentor PMES" }] }),
});

function AteProvaPage() {
  const { state } = useAppState();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state.onboarding) navigate({ to: "/onboarding" });
  }, [state.onboarding, navigate]);

  const schedule = useMemo(() => {
    if (!state.onboarding) return [];
    return generateSchedule(state.onboarding, state.disciplines, 0);
  }, [state.onboarding, state.disciplines]);

  const totalHours = schedule.reduce((sum, day) => sum + day.totalHours, 0);
  const totalBlocks = schedule.reduce((sum, day) => sum + day.blocks.length, 0);
  const daysLeft = state.onboarding ? daysUntil(state.onboarding.examDate) : 0;

  if (!state.onboarding) return null;

  return (
    <AppShell>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="text-xs uppercase tracking-[0.2em] text-primary mb-1.5">
            Cronograma completo
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Até a prova</h1>
          <p className="text-muted-foreground mt-1">
            Planejamento até o dia do concurso, com revisão espaçada e carga respeitando sua rotina.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Metric icon={<Shield className="h-4 w-4" />} label="Dias até a prova" value={daysLeft} />
          <Metric icon={<Clock className="h-4 w-4" />} label="Horas previstas" value={`${totalHours}h`} />
          <Metric
            icon={<CalendarDays className="h-4 w-4" />}
            label="Blocos planejados"
            value={totalBlocks}
          />
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {schedule.slice(0, 9).map((day) => {
            const isToday = day.date === new Date().toISOString().slice(0, 10);
            const date = new Date(day.date + "T00:00:00");
            return (
              <div
                key={day.date}
                className="rounded-lg border bg-card overflow-hidden"
                style={
                  isToday
                    ? { borderColor: "oklch(0.78 0.135 80 / 0.5)", boxShadow: "var(--shadow-gold)" }
                    : undefined
                }
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/30">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      {day.label}
                      {isToday && <span className="text-primary ml-2">· Hoje</span>}
                    </div>
                    <div className="font-semibold tabular-nums">
                      {date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Target className="h-3.5 w-3.5" />
                    {day.blocks.length} atividades
                  </div>
                </div>
                <div className="p-3 space-y-2 min-h-[80px]">
                  {day.blocks.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-6">Descanso</div>
                  ) : (
                    day.blocks.map((b, i) => (
                      <div
                        key={i}
                        className="rounded border border-border bg-background/40 px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-widest text-muted-foreground truncate">
                            {b.disciplineName}
                          </span>
                          <span
                            className={
                              b.kind === "novo"
                                ? "text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-primary/15 text-primary border border-primary/30 shrink-0"
                                : "text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/30 shrink-0"
                            }
                          >
                            {b.kind === "novo" ? "Novo" : "Revisão"}
                          </span>
                        </div>
                        <div className="text-sm font-medium mt-0.5 truncate">{b.topicName}</div>
                        <div className="text-[10px] tabular-nums text-muted-foreground mt-0.5">
                          {b.startTime}–{b.endTime} · {b.durationMin}min
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-lg border border-border bg-card p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold">Visão longa</h2>
              <p className="text-sm text-muted-foreground">Primeiros dias até o sinal final.</p>
            </div>
            <Button variant="outline" onClick={() => navigate({ to: "/cronograma" })}>
              Ver cronograma segmentado
            </Button>
          </div>
          <div className="text-sm text-muted-foreground">
            O plano até a prova prioriza revisões pendentes e mantém a carga diária dentro da sua disponibilidade.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-widest">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-3xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
