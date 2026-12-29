import { useDueCards } from "@/lib/progress";
import { formatDueDate, getLevelColor, getLevelLabel } from "@/lib/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, AlertCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function DueCardsList({ setId }: { setId?: string }) {
  const { data: dueCards, isLoading, error } = useDueCards(setId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Due for Review</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Due for Review</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-600">Failed to load due cards</p>
        </CardContent>
      </Card>
    );
  }

  if (!dueCards || dueCards.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Due for Review</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No cards due for review</p>
            <p className="text-sm text-muted-foreground mt-2">
              Great job! Check back later for more cards to study.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-red-600" />
          Due for Review ({dueCards.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {dueCards.map((card) => (
            <div
              key={card.cardId}
              className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3">
                <Badge className={getLevelColor(card.level)} variant="secondary">
                  {getLevelLabel(card.level)}
                </Badge>
                <div>
                  <p className="text-sm font-medium">Card {card.cardId}</p>
                  <p className="text-xs text-muted-foreground">
                    Reviewed {card.reviewCount} times
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{formatDueDate(card.dueAt)}</p>
                <Link
                  to="/study/$setId"
                  params={{ setId: card.setId }}
                  className="text-xs text-primary hover:underline"
                >
                  Study now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
