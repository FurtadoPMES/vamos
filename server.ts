import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/mentor/AppShell";
import { useAppState, statusLabel, statusColor } from "@/lib/mentor/store";
import type { TopicStatus } from "@/lib/mentor/disciplines";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

export const Route = createFileRoute("/disciplinas")({
  component: DisciplinasPage,
  head: () => ({ meta: [{ title: "Disciplinas · Mentor PMES" }] }),
});

const STATUSES: TopicStatus[] = ["nunca", "estudado", "revisado", "domino"];

function DisciplinasPage() {
  const { state, setTopicStatus, updateTopic } = useAppState();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(state.disciplines[0]?.id ?? null);

  useEffect(() => {
    if (!state.onboarding) navigate({ to: "/onboarding" });
  }, [state.onboarding, navigate]);

  const fmt = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";

  return (
    <AppShell>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="text-xs uppercase tracking-[0.2em] text-primary mb-1.5">
            Edital operacional
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Disciplinas e tópicos</h1>
          <p className="text-muted-foreground mt-1">
            Marque o domínio, registre dificuldade e mantenha o controle do edital.
          </p>
        </div>

        <div className="space-y-4">
          {state.disciplines.map((d) => {
            const isOpen = open === d.id;
            const done = d.topics.filter((t) => t.status !== "nunca").length;
            const pct = Math.round((done / d.topics.length) * 100);
            return (
              <div key={d.id} className="rounded-lg border border-border bg-card overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : d.id)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-secondary/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold">{d.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {done}/{d.topics.length} tópicos · {pct}%
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:block w-32 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full"
                        style={{ width: `${pct}%`, backgroundColor: d.color }}
                      />
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform",
                        isOpen && "rotate-180",
                      )}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-border divide-y divide-border">
                    {d.topics.map((t) => (
                      <div key={t.id} className="px-5 py-4 grid lg:grid-cols-[1.5fr_2fr_1fr] gap-4">
                        <div className="min-w-0">
                          <div className="font-medium truncate">{t.name}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            Estudo: {fmt(t.lastStudy)} · Revisão: {fmt(t.lastReview)}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {STATUSES.map((s) => (
                            <button
                              key={s}
                              onClick={() => setTopicStatus(d.id, t.id, s)}
                              className={cn(
                                "text-[11px] uppercase tracking-wider px-2.5 py-1 rounded border transition-all",
                                t.status === s
                                  ? statusColor(s) + " shadow-sm"
                                  : "border-border text-muted-foreground hover:border-primary/40",
                              )}
                            >
                              {statusLabel(s)}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Dificuldade</span>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                onClick={() => updateTopic(d.id, t.id, { difficulty: n })}
                                className={cn(
                                  "h-6 w-6 text-xs rounded border tabular-nums",
                                  t.difficulty === n
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "border-border text-muted-foreground hover:border-primary/50",
                                )}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8">
          <Button variant="outline" onClick={() => navigate({ to: "/cronograma" })}>
            Atualizar cronograma
          </Button>
        </div>
      </div>
    </AppShell>
  );
}