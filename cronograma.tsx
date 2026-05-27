export type Difficulty = "fácil" | "médio" | "difícil";

export interface Flashcard {
  id: string;
  front: string; // pergunta
  back: string; // resposta
  discipline: string;
  topic?: string;
  createdAt: string;
  lastReview?: string;
  nextReview: string; // ISO date
  reviewStage: number; // 0 = novo, 1-5 = estágios
  difficulty: Difficulty;
  totalReviews: number;
}

export interface FlashcardReview {
  flashcardId: string;
  date: string;
  difficulty: Difficulty;
  timeTaken: number; // segundos
}

// Intervalos de revisão em dias baseado no SM-2 modificado
const REVIEW_INTERVALS: Record<Difficulty, number[]> = {
  fácil: [1, 3, 7, 15, 30], // avança mais rápido
  médio: [1, 2, 4, 8, 15, 30], // progressão padrão
  difícil: [1, 1, 2, 4, 8, 15, 30], // mais repetições iniciais
};

export function getNextReviewDate(
  currentStage: number,
  difficulty: Difficulty
): string {
  const intervals = REVIEW_INTERVALS[difficulty];
  const idx = Math.min(currentStage, intervals.length - 1);
  const days = intervals[idx];

  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function advanceFlashcard(
  flashcard: Flashcard,
  reviewDifficulty: Difficulty
): Flashcard {
  let newStage = flashcard.reviewStage;

  // Lógica de progressão baseada na dificuldade
  if (reviewDifficulty === "fácil") {
    newStage = Math.min(flashcard.reviewStage + 1, 5);
  } else if (reviewDifficulty === "médio") {
    newStage = flashcard.reviewStage + 1;
  } else if (reviewDifficulty === "difícil") {
    // Volta um estágio se for muito difícil
    newStage = Math.max(flashcard.reviewStage - 1, 1);
  }

  newStage = Math.min(newStage, 5);

  return {
    ...flashcard,
    reviewStage: newStage,
    nextReview: getNextReviewDate(newStage, difficulty),
    totalReviews: flashcard.totalReviews + 1,
    lastReview: new Date().toISOString().slice(0, 10),
  };
}

export function isFlashcardDueForReview(flashcard: Flashcard): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return flashcard.nextReview <= today;
}

export function getFlashcardsDueToday(flashcards: Flashcard[]): Flashcard[] {
  return flashcards.filter(isFlashcardDueForReview).sort((a, b) => {
    // Priorizar por dificuldade e estágio
    if (a.difficulty === "difícil" && b.difficulty !== "difícil") return -1;
    if (a.difficulty !== "difícil" && b.difficulty === "difícil") return 1;
    return a.reviewStage - b.reviewStage;
  });
}
