import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import type { Flashcard } from "@/lib/mentor/flashcards";

interface DailyQueueProps {
  flashcards: Flashcard[];
  onDeleteFlashcard?: (id: string) => void;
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

export function DailyQueue({ flashcards, onDeleteFlashcard }: DailyQueueProps) {
  if (flashcards.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Fila de Revisão</CardTitle>
          <CardDescription>Nenhum flashcard para revisar hoje</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-6xl mb-4">📚</p>
          <p className="text-gray-600 text-center">
            Você está em dia com as revisões! Crie novos flashcards para continuar estudando.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Group by difficulty
  const grouped = {
    difícil: flashcards.filter((f) => f.difficulty === "difícil"),
    médio: flashcards.filter((f) => f.difficulty === "médio"),
    fácil: flashcards.filter((f) => f.difficulty === "fácil"),
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Fila de Revisão Diária</CardTitle>
            <CardDescription>
              {flashcards.length} cartão{flashcards.length > 1 ? "s" : ""} para revisar hoje
            </CardDescription>
          </div>
          <Link to="/revisao/revisar">
            <Button>Iniciar Revisão</Button>
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Difficult Cards */}
        {grouped.difícil.length > 0 && (
          <div>
            <h3 className="font-semibold text-red-700 mb-3 flex items-center gap-2">
              ❌ Difícil ({grouped.difícil.length})
            </h3>
            <div className="space-y-2">
              {grouped.difícil.map((card) => (
                <QueueCard
                  key={card.id}
                  flashcard={card}
                  onDelete={onDeleteFlashcard}
                />
              ))}
            </div>
          </div>
        )}

        {/* Medium Cards */}
        {grouped.médio.length > 0 && (
          <div>
            <h3 className="font-semibold text-blue-700 mb-3 flex items-center gap-2">
              ⚠️ Médio ({grouped.médio.length})
            </h3>
            <div className="space-y-2">
              {grouped.médio.map((card) => (
                <QueueCard
                  key={card.id}
                  flashcard={card}
                  onDelete={onDeleteFlashcard}
                />
              ))}
            </div>
          </div>
        )}

        {/* Easy Cards */}
        {grouped.fácil.length > 0 && (
          <div>
            <h3 className="font-semibold text-green-700 mb-3 flex items-center gap-2">
              ✅ Fácil ({grouped.fácil.length})
            </h3>
            <div className="space-y-2">
              {grouped.fácil.map((card) => (
                <QueueCard
                  key={card.id}
                  flashcard={card}
                  onDelete={onDeleteFlashcard}
                />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function QueueCard({
  flashcard,
  onDelete,
}: {
  flashcard: Flashcard;
  onDelete?: (id: string) => void;
}) {
  return (
    <div className="flex items-start justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex-1">
        <p className="font-medium text-gray-900 line-clamp-1">{flashcard.front}</p>
        <p className="text-sm text-gray-600">
          {flashcard.discipline}
          {flashcard.topic && ` • ${flashcard.topic}`}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          Estágio: {flashcard.reviewStage} • Revisões: {flashcard.totalReviews}
        </p>
      </div>
      <div className="flex items-center gap-2 ml-4">
        <Badge className={difficultyColors[flashcard.difficulty]}>
          {difficultyEmoji[flashcard.difficulty]}
        </Badge>
        {onDelete && (
          <button
            onClick={() => onDelete(flashcard.id)}
            className="p-1 hover:bg-red-100 rounded text-red-600 hover:text-red-700"
            title="Deletar"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
