import { useProgressSummary } from "@/lib/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Calendar, Award, BookOpen } from "lucide-react";

export function ProgressSummaryCard() {
  const { data: summary, isLoading, error } = useProgressSummary();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Study Progress</CardTitle>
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
          <CardTitle>Study Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-600">Failed to load progress</p>
        </CardContent>
      </Card>
    );
  }

  if (!summary) return null;

  const masteryPercent =
    summary.totalCards === 0 ? 0 : Math.round((summary.masteredCards / summary.totalCards) * 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Study Progress
        </CardTitle>
        <CardDescription>Your learning statistics</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Mastery Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Overall Mastery</span>
            <span className="text-muted-foreground">{masteryPercent}%</span>
          </div>
          <Progress value={masteryPercent} className="h-2" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{summary.masteredCards} mastered</span>
            <span>{summary.totalCards} total cards</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <StatCard
            icon={Calendar}
            label="Due Today"
            value={summary.dueCards}
            color="text-red-600"
          />
          <StatCard
            icon={BookOpen}
            label="Learning"
            value={summary.learningCards}
            color="text-yellow-600"
          />
          <StatCard
            icon={Award}
            label="Mastered"
            value={summary.masteredCards}
            color="text-green-600"
          />
          <StatCard
            icon={TrendingUp}
            label="Total Reviews"
            value={summary.totalReviews}
            color="text-blue-600"
          />
        </div>

        {/* Average Reviews */}
        <div className="rounded-lg bg-muted p-3 text-center">
          <p className="text-sm text-muted-foreground">Average reviews per card</p>
          <p className="text-2xl font-bold">{summary.avgReviewCount.toFixed(1)}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-lg border p-3 space-y-1">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
