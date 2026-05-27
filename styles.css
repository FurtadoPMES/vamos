import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAppState } from "@/lib/mentor/store";
import { Shield } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Mentor PMES — Sistema de Estudos CFSD" },
      {
        name: "description",
        content:
          "Sistema operacional de estudos adaptativo para aprovação no Concurso CFSD PMES.",
      },
    ],
  }),
});

function Index() {
  const { state } = useAppState();
  const navigate = useNavigate();
  useEffect(() => {
    const t = setTimeout(() => {
      navigate({ to: state.onboarding ? "/dashboard" : "/onboarding" });
    }, 50);
    return () => clearTimeout(t);
  }, [navigate, state.onboarding]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Shield className="h-6 w-6 text-primary animate-pulse" />
        <span className="text-sm tracking-widest uppercase">Carregando Mentor PMES…</span>
      </div>
    </div>
  );
}
