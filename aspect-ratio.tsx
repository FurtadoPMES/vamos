import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Flashcard, Difficulty } from "@/lib/mentor/flashcards";

interface FlashcardReviewProps {
  flashcard: Flashcard;
  index: number;
  total: number;
  onReview: (difficulty: Difficulty) => void;
  onSkip: () => void;
}

const difficultyColors = {
  fácil: "bg-green-100 text-green-800",
  médio: "bg-blue-100 text-blue-800",
  difícil: "bg-red-100 text-red-800",
};

const difficultyEmoji = {
  fácil: "✅",
  médio: "⚠️",
  difícil: "❌",
};

export function FlashcardReview({
  flashcard,
  index,
  total,
  onReview,
  onSkip,
}: FlashcardReviewProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">
              {flashcard.discipline}
              {flashcard.topic && ` - ${flashcard.topic}`}
            </CardTitle>
            <CardDescription>
              Cartão {index + 1} de {total}
            </CardDescription>
          </div>
          <Badge variant="outline" className={difficultyColors[flashcard.difficulty]}>
            {difficultyEmoji[flashcard.difficulty]} {flashcard.difficulty}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Card Content */}
        <div
          onClick={() => setFlipped(!flipped)}
          className="min-h-48 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg cursor-pointer hover:shadow-md transition-shadow flex items-center justify-center text-center border-2 border-dashed border-indigo-200"
        >
          <div>
            <p className="text-sm font-medium text-gray-600 mb-3">
              {flipped ? "Resposta" : "Pergunta"}
            </p>
            <p className="text-2xl text-gray-900">
              {flipped ? flashcard.back : flashcard.front}
            </p>
            <p className="text-xs text-gray-500 mt-4">
              Clique para {flipped ? "ver a pergunta" : "ver a resposta"}
            </p>
          </div>
        </div>

        {/* Progress */}
        <div className="bg-gray-100 h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-gray-600">Estágio</p>
            <p className="text-lg font-semibold">{flashcard.reviewStage}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-gray-600">Revisões</p>
            <p className="text-lg font-semibold">{flashcard.totalReviews}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded">
            <p className="text-gray-600">Próxima</p>
            <p className="text-lg font-semibold">{flashcard.nextReview}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 justify-center pt-4">
          <Button
            variant="outline"
            onClick={onSkip}
            className="flex-1"
          >
            Pular
          </Button>
          <Button
            onClick={() => onReview("difícil")}
            variant="destructive"
            className="flex-1"
          >
            Difícil
          </Button>
          <Button
            onClick={() => onReview("médio")}
            variant="secondary"
            className="flex-1"
          >
            Médio
          </Button>
          <Button
            onClick={() => onReview("fácil")}
            className="flex-1 bg-green-600 hover:bg-green-700"
          >
            Fácil
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
