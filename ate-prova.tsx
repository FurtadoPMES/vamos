export type TopicStatus = "nunca" | "estudado" | "revisado" | "domino";

export interface Topic {
  id: string;
  name: string;
  status: TopicStatus;
  lastStudy: string | null;
  lastReview: string | null;
  difficulty: number; // 1-5
  // Revision engine (intervals: 1, 3, 7, 15, 30 days)
  reviewStage: number; // 0..5  (0 = not in cycle yet)
  nextReview: string | null; // ISO yyyy-mm-dd
  // Cumulative metrics
  totalQuestions: number;
  totalCorrect: number;
  totalTimeMin: number;
  lastContact: string | null; // ISO datetime
}

export interface Discipline {
  id: string;
  name: string;
  color: string;
  topics: Topic[];
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const make = (discId: string, names: string[]): Topic[] =>
  names.map((n) => ({
    id: `${discId}-${slug(n)}`,
    name: n,
    status: "nunca",
    lastStudy: null,
    lastReview: null,
    difficulty: 3,
    reviewStage: 0,
    nextReview: null,
    totalQuestions: 0,
    totalCorrect: 0,
    totalTimeMin: 0,
    lastContact: null,
  }));

export const DEFAULT_DISCIPLINES: Discipline[] = [
  {
    id: "portugues",
    name: "Português",
    color: "oklch(0.78 0.135 80)",
    topics: make("portugues", [
      "Compreensão",
      "Interpretação",
      "Inferência",
      "Tipologia",
      "Gêneros",
      "Variação Linguística",
      "Comunicação",
      "Funções da linguagem",
      "Relações semânticas",
      "Ortografia",
      "Classes gramaticais",
      "Verbos",
      "Concordância",
      "Regência",
      "Coesão",
      "Coerência",
      "Sintaxe",
      "Pontuação",
      "Funções do que",
      "Funções do se",
      "Fonética",
      "Formação de palavras",
      "Crase",
    ]),
  },
  {
    id: "raciocinio",
    name: "Raciocínio Lógico e Matemático",
    color: "oklch(0.65 0.18 30)",
    topics: make("raciocinio", [
      "Estruturas lógicas",
      "Argumentação",
      "Diagramas",
      "Conjuntos",
      "Equações",
      "Sistemas",
      "Inequações",
      "Funções",
      "Matrizes",
      "Determinantes",
      "Sistemas lineares",
      "Análise combinatória",
      "Geometria espacial",
      "Geometria sólidos",
    ]),
  },
  {
    id: "geografia",
    name: "Geografia",
    color: "oklch(0.62 0.14 155)",
    topics: make("geografia", [
      "Movimentos da Terra",
      "Paisagens",
      "Litosfera",
      "Continentes",
      "Oceanos",
      "Relevo",
      "Minerais",
      "Rochas",
      "Solos",
      "Regiões do Brasil",
      "Regiões do ES",
      "Geopolítica",
      "Economia",
      "Biomas",
      "Domínios morfoclimáticos",
      "Atmosfera",
      "Climas",
      "Fenômenos naturais",
      "Hidrosfera",
      "Bacias",
      "Rios",
      "Lagos",
      "Oceanos (hidrografia)",
    ]),
  },
  {
    id: "historia",
    name: "História",
    color: "oklch(0.60 0.16 280)",
    topics: make("historia", [
      "Sociedade colonial",
      "Independência",
      "Estado brasileiro",
      "Estado monárquico",
      "Século XIX",
      "República",
      "Primeira Guerra",
      "Revolução de 1930",
      "Vargas",
      "Segunda Guerra",
      "Democracia",
      "Governos militares",
      "Nova República",
      "Cultura no Brasil republicano",
      "História do ES",
    ]),
  },
];