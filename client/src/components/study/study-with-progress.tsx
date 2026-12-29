/**
 * Example component showing how to integrate progress tracking with study sessions
 * This demonstrates the pattern for recording answers and updating progress
 */

import { useState, useEffect } from "react";
import { useSubmitAnswers, useSetProgress } from "@/lib/progress";
import { toast } from "sonner";

type StudyCard = {
  id: string;
  term: string;
  definition: string;
};

type AnswerRecord = {
  cardId: string;
  correct: boolean;
  responseMs: number;
};

export function StudyWithProgress({
  setId,
  cards,
  onComplete,
}: {
  setId: string;
  cards: StudyCard[];
  onComplete?: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [sessionId, setSessionId] = useState<string>();
  const [startTime, setStartTime] = useState<number>(Date.now());

  const submitAnswers = useSubmitAnswers();
  const { data: progress } = useSetProgress(setId);

  const currentCard = cards[currentIndex];
  const isFinished = currentIndex >= cards.length;

  useEffect(() => {
    // Reset timer when card changes
    setStartTime(Date.now());
  }, [currentIndex]);

  const handleAnswer = async (correct: boolean) => {
    if (!currentCard) return;

    const responseMs = Date.now() - startTime;
    const answer: AnswerRecord = {
      cardId: currentCard.id,
      correct,
      responseMs,
    };

    // Add to local answers buffer
    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);

    // Submit answers batch every 5 cards or when finished
    if (newAnswers.length >= 5 || currentIndex === cards.length - 1) {
      try {
        const result = await submitAnswers.mutateAsync({
          setId,
          sessionId,
          answers: newAnswers,
        });

        // Store session ID for subsequent batches
        if (!sessionId) {
          setSessionId(result.sessionId);
        }

        // Clear the buffer
        setAnswers([]);

        // Show feedback for this card
        const cardResult = result.results.find((r) => r.cardId === currentCard.id);
        if (cardResult) {
          const dueDate = new Date(cardResult.dueAt);
          const daysUntilDue = Math.ceil(
            (dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );

          if (correct) {
            toast.success(
              `Correct! You'll see this card again in ${daysUntilDue} day${
                daysUntilDue !== 1 ? "s" : ""
              }`,
              { duration: 2000 }
            );
          } else {
            toast.error("Incorrect. You'll see this card again soon.", { duration: 2000 });
          }
        }
      } catch (error) {
        toast.error("Failed to record your answer. Please try again.");
        // Keep the answers in the buffer to retry
        return;
      }
    }

    // Move to next card or complete
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (onComplete) {
      onComplete();
    }
  };

  if (isFinished) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <h2 className="text-2xl font-bold mb-4">Session Complete!</h2>
        <p className="text-muted-foreground mb-6">
          You've reviewed {cards.length} cards. Great work!
        </p>
        {progress && (
          <div className="bg-muted rounded-lg p-6 space-y-2">
            <p className="text-sm">
              <strong>Due cards:</strong> {progress.filter((p) => p.status === "due").length}
            </p>
            <p className="text-sm">
              <strong>Learning:</strong> {progress.filter((p) => p.status === "learning").length}
            </p>
            <p className="text-sm">
              <strong>Mastered:</strong> {progress.filter((p) => p.level >= 4).length}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (!currentCard) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-2xl">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex justify-between text-sm mb-2">
            <span>
              Card {currentIndex + 1} of {cards.length}
            </span>
            <span className="text-muted-foreground">
              {submitAnswers.isPending ? "Saving..." : ""}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Card display */}
        <div className="bg-card border rounded-xl p-8 mb-6 min-h-[300px] flex flex-col items-center justify-center">
          <p className="text-sm text-muted-foreground mb-2">Term</p>
          <h3 className="text-3xl font-bold text-center mb-8">{currentCard.term}</h3>
          <p className="text-sm text-muted-foreground mb-2">Definition</p>
          <p className="text-lg text-center text-muted-foreground">{currentCard.definition}</p>
        </div>

        {/* Answer buttons */}
        <div className="flex gap-4">
          <button
            onClick={() => handleAnswer(false)}
            disabled={submitAnswers.isPending}
            className="flex-1 h-16 rounded-full bg-red-100 text-red-700 font-semibold hover:bg-red-200 transition-colors disabled:opacity-50"
          >
            Still Learning
          </button>
          <button
            onClick={() => handleAnswer(true)}
            disabled={submitAnswers.isPending}
            className="flex-1 h-16 rounded-full bg-green-100 text-green-700 font-semibold hover:bg-green-200 transition-colors disabled:opacity-50"
          >
            I Know This
          </button>
        </div>

        {/* Show buffered answers count */}
        {answers.length > 0 && (
          <p className="text-xs text-muted-foreground text-center mt-4">
            {answers.length} answer{answers.length !== 1 ? "s" : ""} pending save
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Usage example in a route:
 * 
 * import { StudyWithProgress } from "@/components/study/study-with-progress";
 * 
 * function StudyRoute() {
 *   const { setId } = useParams();
 *   const { data: set } = useQuery({
 *     queryKey: ["set", setId],
 *     queryFn: () => api.getSet(setId)
 *   });
 * 
 *   if (!set) return <div>Loading...</div>;
 * 
 *   return (
 *     <StudyWithProgress
 *       setId={setId}
 *       cards={set.cards}
 *       onComplete={() => navigate("/flashcards")}
 *     />
 *   );
 * }
 */
