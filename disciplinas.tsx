import { useEffect, useState, useCallback } from "react";
import { DEFAULT_DISCIPLINES, type Discipline, type Topic, type TopicStatus } from "./disciplines";
import { type Flashcard, getNextReviewDate, advanceFlashcard } from "./flashcards";

export type Goal = "fechar" | "revisar" | "manutencao";
export type Weekday = "seg" | "ter" | "qua" | "qui" | "sex" | "sab" | "dom";
export const WEEKDAYS: { key: Weekday; label: string }[] = [
  { key: "seg", label: "Segunda" },
  { key: "ter", label: "Terça" },
  { key: "qua", label: "Quarta" },
  { key: "qui", label: "Quinta" },
  { key: "sex", label: "Sexta" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
];

export interface OnboardingData {
  examDate: string;
  hours: Record<Weekday, number>;
  routine: {
    trabalho: boolean;
    faculdade: boolean;
    academia: boolean;
    outros: string;
  };
  goal: Goal;
  concurso: string;
  nivel: "iniciante" | "intermediario" | "avancado";
  dayStart: string; // "HH:mm"
  restDays: Weekday[];
  redacaoDays: Weekday[];
  weeklyHoursGoal: number;
  redacoesPorSemana: number;
  questoesDiarias: number;
}

export interface StudySession {
  id: string;
  date: string;
  disciplineId: string;
  topicId: string;
  kind: "novo" | "revisao";
  durationMin: number;
  questions: number;
  correct: number;
  difficulty: number;
  energy: number;
  note?: string;
}

export interface RedacaoEntry {
  id: string;
  date: string;
  tema: string;
  nota: number;
  tempoMin: number;
  estrutura: string;
}

export interface AppState {
  onboarding: OnboardingData | null;
  disciplines: Discipline[];
  sessions: StudySession[];
  redacoes: RedacaoEntry[];
  flashcards: Flashcard[];
}

const KEY = "mentor-pmes-v2";
const REVIEW_INTERVALS = [1, 3, 7, 15, 30];

const initial: AppState = {
  onboarding: null,
  disciplines: DEFAULT_DISCIPLINES,
  sessions: [],
  redacoes: [],
  flashcards: [],
};

function addDaysISO(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nextReviewFor(stage: number): string | null {
  if (stage <= 0) return null;
  const idx = Math.min(stage - 1, REVIEW_INTERVALS.length - 1);
  return addDaysISO(REVIEW_INTERVALS[idx]);
}

function backfillTopics(disciplines: Discipline[]): Discipline[] {
  return disciplines.map((d) => ({
    ...d,
    topics: d.topics.map((t) => ({
      ...t,
      reviewStage: t.reviewStage ?? 0,
      nextReview: t.nextReview ?? null,
      totalQuestions: t.totalQuestions ?? 0,
      totalCorrect: t.totalCorrect ?? 0,
      totalTimeMin: t.totalTimeMin ?? 0,
      lastContact: t.lastContact ?? null,
    })),
  }));
}

function load(): AppState {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed.disciplines || parsed.disciplines.length === 0) {
      parsed.disciplines = DEFAULT_DISCIPLINES;
    }
    parsed.disciplines = backfillTopics(parsed.disciplines);
    if (!parsed.sessions) parsed.sessions = [];
    if (!parsed.redacoes) parsed.redacoes = [];
    if (!parsed.flashcards) parsed.flashcards = [];
    if (!parsed.onboarding) parsed.onboarding = initial.onboarding;
    if (!parsed.onboarding.redacaoDays) parsed.onboarding.redacaoDays = ["sab"];
    return parsed;
  } catch {
    return initial;
  }
}

let memState: AppState = initial;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (!loaded && typeof window !== "undefined") {
    memState = load();
    loaded = true;
  }
}

function persist() {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(memState));
  }
  listeners.forEach((l) => l());
}

export function useAppState() {
  ensureLoaded();
  const [, setTick] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    if (!loaded) {
      memState = load();
      loaded = true;
    }
    setHydrated(true);
    setTick((t) => t + 1);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const setOnboarding = useCallback((data: OnboardingData) => {
    memState = { ...memState, onboarding: data };
    persist();
  }, []);

  const updateTopic = useCallback(
    (discId: string, topicId: string, patch: Partial<Topic>) => {
      memState = {
        ...memState,
        disciplines: memState.disciplines.map((d) =>
          d.id !== discId
            ? d
            : { ...d, topics: d.topics.map((t) => (t.id === topicId ? { ...t, ...patch } : t)) },
        ),
      };
      persist();
    },
    [],
  );

  const setTopicStatus = useCallback(
    (discId: string, topicId: string, status: TopicStatus) => {
      const today = new Date().toISOString();
      const cur = memState.disciplines
        .find((d) => d.id === discId)
        ?.topics.find((t) => t.id === topicId);
      const patch: Partial<Topic> = { status, lastContact: today };
      if (status === "estudado") {
        patch.lastStudy = today;
        patch.reviewStage = Math.max(1, cur?.reviewStage || 0);
        patch.nextReview = nextReviewFor(patch.reviewStage!);
      } else if (status === "revisado") {
        patch.lastReview = today;
        const stage = Math.min(5, (cur?.reviewStage || 1) + 1);
        patch.reviewStage = stage;
        patch.nextReview = nextReviewFor(stage);
      } else if (status === "domino") {
        patch.lastReview = today;
        patch.reviewStage = 5;
        patch.nextReview = nextReviewFor(5);
      }
      updateTopic(discId, topicId, patch);
    },
    [updateTopic],
  );

  const recordSession = useCallback(
    (payload: Omit<StudySession, "id" | "date"> & { date?: string }) => {
      const session: StudySession = {
        id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: payload.date ?? new Date().toISOString(),
        ...payload,
      };
      memState = { ...memState, sessions: [session, ...memState.sessions] };

      const taxa = payload.questions > 0 ? payload.correct / payload.questions : 1;
      memState = {
        ...memState,
        disciplines: memState.disciplines.map((d) => {
          if (d.id !== payload.disciplineId) return d;
          return {
            ...d,
            topics: d.topics.map((t) => {
              if (t.id !== payload.topicId) return t;
              let stage = t.reviewStage || 1;
              if (payload.kind === "revisao") {
                if (taxa >= 0.7) stage = Math.min(5, stage + 1);
                else if (taxa < 0.5) stage = Math.max(1, stage - 1);
              } else if (stage === 0) stage = 1;
              return {
                ...t,
                status: t.status === "nunca" ? "estudado" : stage >= 5 ? "domino" : t.status,
                lastContact: session.date,
                lastStudy: payload.kind === "novo" ? session.date : t.lastStudy,
                lastReview: payload.kind === "revisao" ? session.date : t.lastReview,
                totalQuestions: t.totalQuestions + payload.questions,
                totalCorrect: t.totalCorrect + payload.correct,
                totalTimeMin: t.totalTimeMin + payload.durationMin,
                reviewStage: stage,
                nextReview: nextReviewFor(stage),
              };
            }),
          };
        }),
      };
      persist();
    },
    [],
  );

  const markReviewedExternally = useCallback(
    (discId: string, topicId: string) => {
      const cur = memState.disciplines
        .find((d) => d.id === discId)
        ?.topics.find((t) => t.id === topicId);
      const stage = Math.min(5, (cur?.reviewStage || 0) + 1);
      updateTopic(discId, topicId, {
        reviewStage: stage,
        nextReview: nextReviewFor(stage),
        lastReview: new Date().toISOString(),
        lastContact: new Date().toISOString(),
      });
    },
    [updateTopic],
  );

  const addRedacao = useCallback((r: Omit<RedacaoEntry, "id" | "date"> & { date?: string }) => {
    const entry: RedacaoEntry = {
      id: `r-${Date.now()}`,
      date: r.date ?? new Date().toISOString(),
      ...r,
    };
    memState = { ...memState, redacoes: [entry, ...memState.redacoes] };
    persist();
  }, []);

  const reset = useCallback(() => {
    memState = { ...initial, disciplines: DEFAULT_DISCIPLINES };
    persist();
  }, []);

  const createFlashcard = useCallback(
    (front: string, back: string, discipline: string, topic?: string, difficulty = "médio" as const) => {
      const flashcard: Flashcard = {
        id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        front,
        back,
        discipline,
        topic,
        difficulty,
        createdAt: new Date().toISOString().slice(0, 10),
        nextReview: new Date().toISOString().slice(0, 10),
        reviewStage: 0,
        totalReviews: 0,
      };
      memState = { ...memState, flashcards: [flashcard, ...memState.flashcards] };
      persist();
      return flashcard;
    },
    []
  );

  const reviewFlashcard = useCallback(
    (flashcardId: string, difficulty: "fácil" | "médio" | "difícil") => {
      const flashcard = memState.flashcards.find((f) => f.id === flashcardId);
      if (!flashcard) return;

      const updated = advanceFlashcard(flashcard, difficulty);
      memState = {
        ...memState,
        flashcards: memState.flashcards.map((f) => (f.id === flashcardId ? updated : f)),
      };
      persist();
      return updated;
    },
    []
  );

  const deleteFlashcard = useCallback((flashcardId: string) => {
    memState = {
      ...memState,
      flashcards: memState.flashcards.filter((f) => f.id !== flashcardId),
    };
    persist();
  }, []);

  return {
    state: memState,
    hydrated,
    setOnboarding,
    updateTopic,
    setTopicStatus,
    recordSession,
    markReviewedExternally,
    addRedacao,
    reset,
    createFlashcard,
    reviewFlashcard,
    deleteFlashcard,
  };
}

export function statusLabel(s: TopicStatus) {
  return {
    nunca: "Nunca estudei",
    estudado: "Estudado",
    revisado: "Revisado",
    domino: "Domino",
  }[s];
}

export function statusColor(s: TopicStatus) {
  return {
    nunca: "bg-muted text-muted-foreground border-border",
    estudado: "bg-primary/10 text-primary border-primary/30",
    revisado: "bg-accent/15 text-accent border-accent/40",
    domino:
      "bg-gradient-to-r from-primary to-primary/70 text-primary-foreground border-primary",
  }[s];
}