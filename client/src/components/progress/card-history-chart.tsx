import { useCardReviewHistory } from "@/lib/progress";
import { formatReviewTime, getLevelLabel } from "@/lib/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, History } from "lucide-react";

export function CardHistoryChart({ cardId, limit = 20 }: { cardId: string; limit?: number }) {
  const { data: history, isLoading, error } = useCardReviewHistory(cardId, limit);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Review History</CardTitle>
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
          <CardTitle>Review History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-600">Failed to load history</p>
        </CardContent>
      </Card>
    );
  }

  if (!history || history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Review History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <History className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No reviews yet</p>
            <p className="text-sm text-muted-foreground mt-2">
              Study this card to start building your history.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const correctCount = history.filter((r) => r.correct).length;
  const accuracy = Math.round((correctCount / history.length) * 100);
  const avgResponseTime =
    history.reduce((sum, r) => sum + r.responseMs, 0) / history.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Review History
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 rounded-lg bg-muted p-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Total Reviews</p>
            <p className="text-2xl font-bold">{history.length}</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Accuracy</p>
            <p className="text-2xl font-bold text-green-600">{accuracy}%</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Avg Time</p>
            <p className="text-2xl font-bold">{formatReviewTime(avgResponseTime)}</p>
          </div>
        </div>

        {/* Timeline */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Recent Activity</h4>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {history.map((review) => (
              <div
                key={review.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-3">
                  {review.correct ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {getLevelLabel(review.levelAfter)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Next in {review.intervalAfterDays} day
                        {review.intervalAfterDays !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(review.reviewedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium">{formatReviewTime(review.responseMs)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
