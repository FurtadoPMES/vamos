import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { Difficulty } from "@/lib/mentor/flashcards";

interface CreateFlashcardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disciplines: string[];
  onCreate: (data: {
    front: string;
    back: string;
    discipline: string;
    topic?: string;
    difficulty: Difficulty;
  }) => void;
}

export function CreateFlashcardDialog({
  open,
  onOpenChange,
  disciplines,
  onCreate,
}: CreateFlashcardDialogProps) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("médio");

  const handleCreate = () => {
    if (!front.trim() || !back.trim() || !discipline) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    onCreate({
      front: front.trim(),
      back: back.trim(),
      discipline,
      topic: topic.trim() || undefined,
      difficulty,
    });

    setFront("");
    setBack("");
    setDiscipline("");
    setTopic("");
    setDifficulty("médio");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Criar Flashcard</DialogTitle>
          <DialogDescription>
            Adicione uma nova pergunta e resposta para revisar
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="discipline">Disciplina *</Label>
            <Select value={discipline} onValueChange={setDiscipline}>
              <SelectTrigger id="discipline">
                <SelectValue placeholder="Selecione uma disciplina" />
              </SelectTrigger>
              <SelectContent>
                {disciplines.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="topic">Tópico (opcional)</Label>
            <Input
              id="topic"
              placeholder="Ex: Leis Penais"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="front">Pergunta *</Label>
            <Textarea
              id="front"
              placeholder="O que você quer revisar?"
              value={front}
              onChange={(e) => setFront(e.target.value)}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="back">Resposta *</Label>
            <Textarea
              id="back"
              placeholder="Resposta ou explicação"
              value={back}
              onChange={(e) => setBack(e.target.value)}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="difficulty">Dificuldade esperada</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
              <SelectTrigger id="difficulty">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fácil">Fácil</SelectItem>
                <SelectItem value="médio">Médio</SelectItem>
                <SelectItem value="difícil">Difícil</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleCreate}>Criar Flashcard</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
