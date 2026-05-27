import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Shield,
  Settings,
  Sun,
  CalendarRange,
  BarChart3,
  Target,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ClientOnly } from "./ClientOnly";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/hoje", label: "Hoje", icon: Sun },
  { to: "/cronograma", label: "Cronograma", icon: CalendarDays },
  { to: "/semana", label: "Semana", icon: CalendarRange },
  { to: "/mes", label: "Mês", icon: BarChart3 },
  { to: "/revisao", label: "Revisão", icon: RotateCcw },
  { to: "/ate-prova", label: "Até a prova", icon: Target },
  { to: "/disciplinas", label: "Disciplinas", icon: BookOpen },
  { to: "/onboarding", label: "Configurações", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const loc = useLocation();
  return (
    <div className="min-h-screen flex bg-background" suppressHydrationWarning>
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="px-6 py-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div
              className="h-9 w-9 rounded-md flex items-center justify-center text-primary-foreground"
              style={{ background: "var(--gradient-premium)", boxShadow: "var(--shadow-gold)" }}
            >
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wider text-foreground">MENTOR PMES</div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                CFSD · Operacional
              </div>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map((item) => {
            const active = loc.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-primary border border-primary/30"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border text-[10px] tracking-widest text-muted-foreground uppercase">
          Disciplina · Honra · Aprovação
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center gap-3 px-4 h-14 border-b border-border bg-sidebar">
          <Shield className="h-5 w-5 text-primary" />
          <span className="font-bold tracking-wider">MENTOR PMES</span>
        </header>
        <main className="flex-1 overflow-x-hidden">
          <ClientOnly
            fallback={
              <div className="flex items-center justify-center h-[60vh] text-muted-foreground text-sm tracking-widest uppercase">
                Carregando…
              </div>
            }
          >
            {children}
          </ClientOnly>
        </main>
        <nav className="lg:hidden grid grid-cols-5 border-t border-border bg-sidebar">
          {nav.slice(0, 5).map((item) => {
            const active = loc.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center justify-center py-2.5 text-[10px] gap-1",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}