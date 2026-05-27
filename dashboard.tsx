import type { Discipline, Topic } from "./disciplines";
import type { OnboardingData, Weekday } from "./store";
import { WEEKDAYS } from "./store";

export interface StudyBlock {
  disciplineId: string;
  disciplineName: string;
  topicId: string;
  topicName: string;
  kind: "novo" | "revisao";
  durationMin: number;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  questions: number;
  flashcards: number;
  redacao?: boolean;
}

export interface DaySchedule {
  date: string; // ISO date (yyyy-mm-dd)
  weekday: Weekday;
  label: string;
  totalHours: number;
  goalHours: number;
  blocks: StudyBlock[];
}

export interface WeekSchedule {
  weekIndex: number;
  startDate: string;
  endDate: string;
  objective: string;
  totalHours: number;
  totalBlocks: number;
  totalQuestions: number;
  redacoes: number;
  days: DaySchedule[];
}

const weekdayFromJsDay = (d: number): Weekday => {
  const map: Weekday[] = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
  return map[d];
};

function priorityScore(t: Topic): number {
  const statusWeight = { nunca: 4, estudado: 3, revisado: 1.5, domino: 0.5 }[t.status];
  const diffWeight = (t.difficulty || 3) / 3;
  const overdueBoost = (() => {
    if (!t.nextReview) return 1;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(t.nextReview + "T00:00:00");
    const diff = (today.getTime() - due.getTime()) / 86_400_000;
    if (diff > 0) return 1 + Math.min(3, diff / 3); // mais atrasado, mais prioridade
    return 1;
  })();
  return statusWeight * diffWeight * overdueBoost;
}

const MAX_NEW_PER_DISCIPLINE = 2;
const BREAK_MIN = 20;
const NEW_MIN = 80;
const REV_MIN = 60;

export function capacityForHours(h: number): number {
  if (h <= 0) return 0;
  if (h < 2.5) return 1;
  if (h < 4.5) return 2;
  if (h < 6.5) return 3;
  if (h < 8.5) return 4;
  return 5;
}

function isReviewDue(topic: Topic, today: Date): boolean {
  if (topic.status === "nunca") return false;
  if (!topic.nextReview) return true;
  const due = new Date(topic.nextReview + "T00:00:00");
  return due.getTime() <= today.getTime();
}

function parseHHmm(s: string): { h: number; m: number } {
  const [h, m] = s.split(":").map(Number);
  return { h: Number.isFinite(h) ? h : 9, m: Number.isFinite(m) ? m : 0 };
}

function fmtHHmm(h: number, m: number): string {
  const hh = String(((h % 24) + 24) % 24).padStart(2, "0");
  const mm = String(((m % 60) + 60) % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function addMin(start: string, addMinutes: number): string {
  const { h, m } = parseHHmm(start);
  const total = h * 60 + m + addMinutes;
  return fmtHHmm(Math.floor(total / 60), total % 60);
}

function nextReviewFrom(stage: number, baseDate: Date): string {
  const idx = Math.min(Math.max(stage - 1, 0), 4);
  const next = new Date(baseDate);
  next.setDate(next.getDate() + [1, 3, 7, 15, 30][idx]);
  return next.toISOString().slice(0, 10);
}

function getWeekStart(date: Date): string {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
}

type TopicState = {
  discipline: Discipline;
  topic: Topic;
};

export function generateSchedule(
  onboarding: OnboardingData,
  disciplines: Discipline[],
  daysAhead = 14,
): DaySchedule[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(onboarding.examDate || addDaysISO(60));
  exam.setHours(0, 0, 0, 0);

  const daysToExam = daysUntil(onboarding.examDate || addDaysISO(60));
  const totalDays = daysAhead === 0 ? Math.max(1, daysToExam + 1) : Math.max(1, daysAhead);
  const validDisciplines = disciplines.filter((d) => d.topics.length > 0);
  if (validDisciplines.length === 0) return [];

  const topicState: TopicState[] = validDisciplines.flatMap((discipline) =>
    discipline.topics.map((topic) => ({ discipline, topic: { ...topic } })),
  );

  const dayLayouts = Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    if (date > exam) return null;
    const wd = weekdayFromJsDay(date.getDay());
    const isRest = new Set(onboarding.restDays || []).has(wd);
    const hours = isRest ? 0 : onboarding.hours[wd] || 0;
    const label = WEEKDAYS.find((w) => w.key === wd)?.label || wd;
    return {
      date,
      dateISO: date.toISOString().slice(0, 10),
      weekday: wd as Weekday,
      label,
      isRest,
      hours,
      capacity: capacityForHours(hours),
      redacaoReserved: false,
      blocks: [] as StudyBlock[],
    };
  }).filter(Boolean) as Array<{
    date: Date;
    dateISO: string;
    weekday: Weekday;
    label: string;
    isRest: boolean;
    hours: number;
    capacity: number;
    redacaoReserved: boolean;
    blocks: StudyBlock[];
  }>;

  const weeks = new Map<string, typeof dayLayouts>();
  dayLayouts.forEach((day) => {
    const weekKey = getWeekStart(day.date);
    const list = weeks.get(weekKey) ?? [];
    list.push(day);
    weeks.set(weekKey, list);
  });

  const redacoesPorSemana = onboarding.redacoesPorSemana || 0;
  if (redacoesPorSemana > 0) {
    for (const weekDays of weeks.values()) {
      const candidates = weekDays
        .filter((day) =>
          !day.isRest &&
          day.hours >= 2 &&
          onboarding.redacaoDays.includes(day.weekday),
        )
        .sort((a, b) => a.date.getTime() - b.date.getTime());
      const target = Math.min(redacoesPorSemana, candidates.length);
      const selected: Set<number> = new Set();
      const previousSelected: Set<number> = new Set();
      for (let idx = 0; idx < target; idx += 1) {
        let candidateIndex = Math.round(((idx + 1) / (target + 1)) * (candidates.length - 1));
        let attempts = 0;
        while (
          (selected.has(candidateIndex) ||
            (candidateIndex > 0 && selected.has(candidateIndex - 1)) ||
            (candidateIndex < candidates.length - 1 && selected.has(candidateIndex + 1))) &&
          attempts < candidates.length
        ) {
          candidateIndex = (candidateIndex + 1) % candidates.length;
          attempts += 1;
        }
        if (selected.has(candidateIndex)) {
          candidateIndex = candidates.findIndex((_, i) => !selected.has(i));
        }
        if (candidateIndex >= 0 && candidateIndex < candidates.length) {
          selected.add(candidateIndex);
          candidates[candidateIndex].redacaoReserved = true;
        }
      }
    }
  }

  const getAvailableReviews = (day: Date) =>
    topicState
      .filter((entry) => entry.topic.status !== "nunca" && isReviewDue(entry.topic, day))
      .sort((a, b) => {
        const aDue = a.topic.nextReview ? new Date(a.topic.nextReview + "T00:00:00").getTime() : 0;
        const bDue = b.topic.nextReview ? new Date(b.topic.nextReview + "T00:00:00").getTime() : 0;
        return aDue - bDue || priorityScore(b.topic) - priorityScore(a.topic);
      });

  const getAvailableNew = () =>
    topicState
      .filter((entry) => entry.topic.status === "nunca")
      .sort((a, b) => priorityScore(b.topic) - priorityScore(a.topic));

  const disciplineCount = (selected: Array<{ discipline: Discipline }>, disciplineId: string) =>
    selected.filter((item) => item.discipline.id === disciplineId).length;

  dayLayouts.forEach((day) => {
    const capacity = Math.max(0, day.capacity - (day.redacaoReserved ? 1 : 0));
    if (capacity === 0) {
      if (day.redacaoReserved) {
        const startTime = onboarding.dayStart || "09:00";
        const endTime = addMin(startTime, 90);
        day.blocks.push({
          disciplineId: "redacao",
          disciplineName: "Redação",
          topicId: "redacao-tema",
          topicName: "Tema dissertativo",
          kind: "novo",
          durationMin: 90,
          startTime,
          endTime,
          questions: 0,
          flashcards: 0,
          redacao: true,
        });
      }
      return;
    }

    const dueTopics = getAvailableReviews(day.date);
    const newTopics = getAvailableNew();
    const blocks: Array<{ discipline: Discipline; topic: Topic; kind: "novo" | "revisao" }> = [];

    const reviewTarget = Math.min(capacity, Math.max(1, Math.round(capacity * 0.45)));
    for (const candidate of dueTopics) {
      if (blocks.filter((b) => b.kind === "revisao").length >= reviewTarget) break;
      if (blocks.length >= capacity) break;
      const sameTopic = blocks.some((b) => b.topic.id === candidate.topic.id);
      if (sameTopic) continue;
      if (disciplineCount(blocks, candidate.discipline.id) >= 2) continue;
      blocks.push({ discipline: candidate.discipline, topic: candidate.topic, kind: "revisao" });
    }

    const disciplineWeights = new Map(validDisciplines.map((d) => [d.id, 0]));
    blocks.forEach((block) => {
      disciplineWeights.set(block.discipline.id, (disciplineWeights.get(block.discipline.id) ?? 0) + 1);
    });

    while (blocks.length < capacity && newTopics.length > 0) {
      const available = newTopics.filter((entry) => !blocks.some((b) => b.topic.id === entry.topic.id));
      if (available.length === 0) break;
      available.sort((a, b) =>
        (disciplineWeights.get(a.discipline.id) ?? 0) - (disciplineWeights.get(b.discipline.id) ?? 0) ||
        priorityScore(b.topic) - priorityScore(a.topic),
      );
      const next = available[0];
      const used = disciplineCount(blocks, next.discipline.id);
      if (used >= MAX_NEW_PER_DISCIPLINE) {
        const other = available.find((entry) => disciplineCount(blocks, entry.discipline.id) < MAX_NEW_PER_DISCIPLINE);
        if (!other) break;
        blocks.push({ discipline: other.discipline, topic: other.topic, kind: "novo" });
        disciplineWeights.set(other.discipline.id, (disciplineWeights.get(other.discipline.id) ?? 0) + 1);
        continue;
      }
      blocks.push({ discipline: next.discipline, topic: next.topic, kind: "novo" });
      disciplineWeights.set(next.discipline.id, (disciplineWeights.get(next.discipline.id) ?? 0) + 1);
    }

    if (blocks.length < capacity) {
      for (const candidate of dueTopics) {
        if (blocks.length >= capacity) break;
        if (blocks.some((b) => b.topic.id === candidate.topic.id && b.kind === "revisao")) continue;
        blocks.push({ discipline: candidate.discipline, topic: candidate.topic, kind: "revisao" });
      }
    }

    let cursorTime = onboarding.dayStart || "09:00";
    const questionsPerBlock = Math.max(5, Math.round((onboarding.questoesDiarias || 20) / Math.max(1, capacity)));
    blocks.forEach((block) => {
      const duration = block.kind === "novo" ? NEW_MIN : REV_MIN;
      const startTime = cursorTime;
      const endTime = addMin(startTime, duration);
      day.blocks.push({
        disciplineId: block.discipline.id,
        disciplineName: block.discipline.name,
        topicId: block.topic.id,
        topicName: block.topic.name,
        kind: block.kind,
        durationMin: duration,
        startTime,
        endTime,
        questions: block.kind === "revisao" ? Math.round(questionsPerBlock * 0.7) : questionsPerBlock,
        flashcards: block.kind === "revisao" ? 15 : 8,
      });
      cursorTime = addMin(endTime, BREAK_MIN);

      const newStatus = block.kind === "novo" ? "estudado" : block.topic.status;
      const nextStage = block.kind === "novo" ? Math.max(1, block.topic.reviewStage || 1) : Math.min(5, (block.topic.reviewStage || 1) + 1);
      block.topic.status = newStatus;
      block.topic.reviewStage = nextStage;
      block.topic.nextReview = nextReviewFrom(nextStage, day.date);
      block.topic.lastContact = `${day.dateISO}T00:00:00`;
    });

    if (day.redacaoReserved) {
      const startTime = cursorTime;
      const endTime = addMin(startTime, 90);
      day.blocks.push({
        disciplineId: "redacao",
        disciplineName: "Redação",
        topicId: "redacao-tema",
        topicName: "Tema dissertativo",
        kind: "novo",
        durationMin: 90,
        startTime,
        endTime,
        questions: 0,
        flashcards: 0,
        redacao: true,
      });
    }
  });

  return dayLayouts.map((day) => ({
    date: day.dateISO,
    weekday: day.weekday,
    label: day.label,
    totalHours: day.hours,
    goalHours: day.hours,
    blocks: day.blocks,
  }));
}

function addDaysISO(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Agrupa o cronograma em semanas (segunda → domingo). */
export function groupIntoWeeks(days: DaySchedule[]): WeekSchedule[] {
  if (days.length === 0) return [];
  const weeks: WeekSchedule[] = [];
  let current: DaySchedule[] = [];
  days.forEach((d) => {
    if (current.length && d.weekday === "seg") {
      weeks.push(buildWeek(weeks.length, current));
      current = [];
    }
    current.push(d);
  });
  if (current.length) weeks.push(buildWeek(weeks.length, current));
  return weeks;
}

function buildWeek(index: number, days: DaySchedule[]): WeekSchedule {
  const totalHours = days.reduce((sum, d) => sum + d.totalHours, 0);
  const totalBlocks = days.reduce((sum, d) => sum + d.blocks.length, 0);
  const totalQuestions = days.reduce(
    (sum, d) => sum + d.blocks.reduce((s, b) => s + b.questions, 0),
    0,
  );
  const redacoes = days.reduce(
    (sum, d) => sum + d.blocks.filter((b) => b.redacao).length,
    0,
  );
  return {
    weekIndex: index,
    startDate: days[0].date,
    endDate: days[days.length - 1].date,
    objective:
      index === 0
        ? "Calibrar a rotina e cobrir prioridades"
        : `Avançar edital e revisar acumulado · Semana ${index + 1}`,
    totalHours,
    totalBlocks,
    totalQuestions,
    redacoes,
    days,
  };
}

export function daysUntil(dateISO: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateISO);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / 86_400_000));
}