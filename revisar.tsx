import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/mentor/AppShell";
import { useAppState } from "@/lib/mentor/store";
import { daysUntil, generateSchedule } from "@/lib/mentor/schedule";
import { Button } from "@/components/ui/button";
import { Calendar } from "lucide-react";

export const Route = createFileRoute("/cronograma")({
  component: CronogramaPage,
  head: () => ({ meta: [{ title: "Cronograma · Mentor PMES" }] }),
});

function CronogramaPage() {
  const { state } = useAppState();
  const navigate = useNavigate();
  const [range, setRange] = useState<7 | 14 | 30 | 0>(14);

  useEffect(() => {
    if (!state.onboarding) navigate({ to: "/onboarding" });
  }, [state.onboarding, navigate]);

  const schedule = useMemo(() => {
    if (!state.onboarding) return [];
    const days = range === 0 ? daysUntil(state.onboarding.examDate) || 1 : range;
    return generateSchedule(state.onboarding, state.disciplines, days);
  }, [state.onboarding, state.disciplines, range]);

  if (!state.onboarding) return null;

  return (
    <AppShell>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-primary mb-1.5">
              Plano de batalha
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Cronograma adaptativo</h1>
            <p className="text-muted-foreground mt-1">
              Conteúdo novo intercalado com revisão. Gerado a partir do seu progresso.
            </p>
          </div>
          <div className="flex gap-2">
            {([7, 14, 30, 0] as const).map((r) => (
              <Button
                key={r}
                variant={range === r ? "default" : "outline"}
                size="sm"
                onClick={() => setRange(r)}
              >
                {r === 0 ? "Até a prova" : `${r} dias`}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {schedule.map((day) => {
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
                    <Calendar className="h-3.5 w-3.5" />
                    {day.totalHours}h
                  </div>
                </div>
                <div className="p-3 space-y-2 min-h-[80px]">
                  {day.blocks.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-6">
                      Dia de descanso
                    </div>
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
                          {b.startTime}–{b.endTime} · {b.questions}q
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}