# Client Progress Integration Guide

This guide explains how to use the progress tracking and study endpoints in the StudyMate client application.

## Overview

The client now has full integration with the backend progress tracking system, including:

- ✅ Card progress tracking (new, learning, due, mastered)
- ✅ Spaced repetition state management
- ✅ Review history and analytics
- ✅ Starred/bookmarked cards
- ✅ Study session recording with automatic progress updates
- ✅ React Query hooks for easy data fetching and mutations

## Files Added/Modified

### Core Files

1. **`src/lib/api.ts`** - Updated with new endpoints and types
2. **`src/lib/progress.ts`** - React Query hooks and helper functions
3. **`src/components/progress/progress-summary-card.tsx`** - Display overall progress
4. **`src/components/progress/due-cards-list.tsx`** - Show cards due for review
5. **`src/components/progress/card-history-chart.tsx`** - Review history visualization
6. **`src/components/study/study-with-progress.tsx`** - Example study integration

## API Methods

### Study Endpoints (Existing - Now Properly Typed)

```typescript
// Submit answer in learn mode
api.submitLearnAnswer(setId, {
  cardId: "card_123",
  correct: true,
  sessionId: "optional_session_id",
  responseMs: 2500 // optional
});

// Submit batch answers (flashcards, spaced repetition)
api.submitAnswers({
  setId: "set_abc",
  sessionId: "optional_session_id",
  answers: [
    { cardId: "card_1", correct: true, responseMs: 2000 },
    { cardId: "card_2", correct: false, responseMs: 3500 }
  ]
});
```

### Progress Endpoints (New)

```typescript
// Get overall progress summary
const summary = await api.getProgressSummary();

// Get due cards (all or filtered by set)
const dueCards = await api.getDueCards();
const setDueCards = await api.getDueCards("set_abc");

// Get starred cards
const starred = await api.getStarredCards();

// Get progress for all cards in a set
const setProgress = await api.getSetProgress("set_abc");

// Get progress for a specific card
const cardProgress = await api.getCardProgress("card_123");

// Get review history for a card
const history = await api.getCardReviewHistory("card_123", 50);

// Reset progress
await api.resetSetProgress("set_abc");
await api.resetCardProgress("card_123");

// Toggle star
await api.toggleStarCard("card_123");
```

### User Settings Endpoints (New)

```typescript
// Get user settings
const settings = await api.getSettings();

// Update user settings
const updated = await api.updateSettings({
  dailyGoalCards: 30,
  defaultStudyMode: "spaced",
  shuffleByDefault: false,
  startWith: "definition"
});
```

## React Query Hooks

### Progress Hooks

```typescript
import {
  useProgressSummary,
  useDueCards,
  useStarredCards,
  useSetProgress,
  useCardProgress,
  useCardReviewHistory,
} from "@/lib/progress";

// In your component
function MyComponent() {
  const { data: summary, isLoading } = useProgressSummary();
  const { data: dueCards } = useDueCards();
  const { data: setProgress } = useSetProgress("set_abc");
  const { data: history } = useCardReviewHistory("card_123");
  
  // ...
}
```

### Mutation Hooks

```typescript
import {
  useSubmitAnswers,
  useSubmitLearnAnswer,
  useResetSetProgress,
  useToggleStarCard,
} from "@/lib/progress";

function StudyComponent() {
  const submitAnswers = useSubmitAnswers();
  const toggleStar = useToggleStarCard();
  
  const handleAnswer = async (cardId: string, correct: boolean) => {
    await submitAnswers.mutateAsync({
      setId: "set_abc",
      answers: [{ cardId, correct, responseMs: 2500 }]
    });
    // Progress is automatically invalidated and refetched
  };
  
  const handleStarToggle = async (cardId: string) => {
    await toggleStar.mutateAsync(cardId);
    // Starred cards list is automatically refreshed
  };
}
```

## Helper Functions

```typescript
import {
  getProgressStatusColor,
  getLevelLabel,
  getLevelColor,
  formatReviewTime,
  formatDueDate,
} from "@/lib/progress";

// Status colors
getProgressStatusColor("due"); // "text-red-600"

// Level labels
getLevelLabel(0); // "New"
getLevelLabel(4); // "Mastered"

// Level colors (Tailwind classes)
getLevelColor(2); // "bg-yellow-200 text-yellow-700"

// Format response time
formatReviewTime(2500); // "2.5s"
formatReviewTime(65000); // "1m 5s"

// Format due dates
formatDueDate(Date.now()); // "Due today"
formatDueDate(Date.now() + 86400000); // "Due tomorrow"
```

## Component Examples

### 1. Progress Summary Dashboard

```tsx
import { ProgressSummaryCard } from "@/components/progress/progress-summary-card";

function Dashboard() {
  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold mb-6">My Progress</h1>
      <ProgressSummaryCard />
    </div>
  );
}
```

### 2. Due Cards Widget

```tsx
import { DueCardsList } from "@/components/progress/due-cards-list";

function HomePage() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <DueCardsList /> {/* All due cards */}
      <DueCardsList setId="set_abc" /> {/* Due cards for specific set */}
    </div>
  );
}
```

### 3. Card Detail with History

```tsx
import { CardHistoryChart } from "@/components/progress/card-history-chart";

function CardDetailPage({ cardId }: { cardId: string }) {
  return (
    <div className="container py-8">
      <CardHistoryChart cardId={cardId} limit={20} />
    </div>
  );
}
```

### 4. Study Session with Progress

```tsx
import { StudyWithProgress } from "@/components/study/study-with-progress";

function StudyPage() {
  const { setId } = useParams();
  const { data: set } = useQuery({
    queryKey: ["set", setId],
    queryFn: () => api.getSet(setId)
  });

  if (!set) return <div>Loading...</div>;

  return (
    <StudyWithProgress
      setId={setId}
      cards={set.cards}
      onComplete={() => navigate("/flashcards")}
    />
  );
}
```

## How Progress Updates Work

### Automatic Flow

1. **User answers a card** → `submitAnswers` or `submitLearnAnswer` is called
2. **Backend records answer** → Updates `cardProgress` and creates `reviewLog`
3. **Backend returns results** → Includes new intervals and due dates
4. **Client invalidates queries** → React Query refetches affected data
5. **UI updates automatically** → Progress bars, due counts, etc. refresh

### Example Flow

```typescript
// User clicks "I know this"
const handleKnow = async () => {
  const result = await submitAnswers.mutateAsync({
    setId: "set_abc",
    answers: [{ cardId: "card_1", correct: true, responseMs: 2000 }]
  });
  
  // Backend response includes:
  // {
  //   sessionId: "sess_xyz",
  //   setId: "set_abc",
  //   results: [{
  //     cardId: "card_1",
  //     correct: true,
  //     levelAfter: 2,
  //     intervalAfterDays: 6,
  //     dueAt: 1735000000000
  //   }]
  // }
  
  // These queries are automatically invalidated and refetched:
  // - useSetProgress("set_abc")
  // - useProgressSummary()
  // - useDueCards("set_abc")
  // - useCardProgress("card_1")
};
```

## Progress States

### Card Status

- **`new`** - Never reviewed (blue)
- **`learning`** - In progress, not yet due (yellow)
- **`due`** - Ready for review (red)

### Card Levels (0-4)

- **Level 0** - New or failed (interval = 0 days)
- **Level 1** - Just learned (interval = 1 day)
- **Level 2** - Short-term (interval 2-6 days)
- **Level 3** - Medium-term (interval 7-20 days)
- **Level 4** - Mastered (interval 21+ days)

## Best Practices

### 1. Batch Answers

Submit answers in batches (every 5-10 cards) instead of one at a time:

```typescript
const [answerBuffer, setAnswerBuffer] = useState<Answer[]>([]);

const handleAnswer = (cardId: string, correct: boolean) => {
  const newBuffer = [...answerBuffer, { cardId, correct }];
  
  if (newBuffer.length >= 5) {
    submitAnswers.mutate({ setId, answers: newBuffer });
    setAnswerBuffer([]);
  } else {
    setAnswerBuffer(newBuffer);
  }
};
```

### 2. Session Management

Keep the same `sessionId` throughout a study session:

```typescript
const [sessionId, setSessionId] = useState<string>();

const handleFirstAnswer = async () => {
  const result = await submitAnswers.mutateAsync({
    setId,
    answers: [/* ... */]
  });
  setSessionId(result.sessionId); // Save for next batch
};

const handleNextAnswer = async () => {
  await submitAnswers.mutateAsync({
    setId,
    sessionId, // Reuse session ID
    answers: [/* ... */]
  });
};
```

### 3. Optimistic Updates

For better UX, update UI optimistically before backend confirms:

```typescript
const toggleStar = useToggleStarCard();
const queryClient = useQueryClient();

const handleToggleStar = async (cardId: string) => {
  // Optimistically update
  queryClient.setQueryData(
    progressKeys.starredCards(),
    (old) => /* update starred list */
  );
  
  try {
    await toggleStar.mutateAsync(cardId);
  } catch (error) {
    // Revert on error
    queryClient.invalidateQueries({ queryKey: progressKeys.starredCards() });
    toast.error("Failed to update");
  }
};
```

### 4. Error Handling

Always handle submission errors gracefully:

```typescript
const submitAnswers = useSubmitAnswers();

const handleAnswer = async (answer: Answer) => {
  try {
    await submitAnswers.mutateAsync({
      setId,
      answers: [answer]
    });
    toast.success("Answer recorded!");
  } catch (error) {
    toast.error("Failed to record answer. It will be saved when you're online.");
    // Optionally: store in localStorage to retry later
  }
};
```

## TypeScript Types

All types are exported from `@/lib/api`:

```typescript
import type {
  CardProgressDetail,
  CardProgressStatus,
  ProgressSummary,
  DueCard,
  StarredCard,
  ReviewHistoryItem,
  AnswerResult,
  SubmitAnswersResponse,
  UserSettings,
} from "@/lib/api";
```

## Query Keys

For advanced query management:

```typescript
import { progressKeys } from "@/lib/progress";

// Invalidate all progress queries
queryClient.invalidateQueries({ queryKey: progressKeys.all });

// Invalidate specific queries
queryClient.invalidateQueries({ queryKey: progressKeys.summary() });
queryClient.invalidateQueries({ queryKey: progressKeys.setProgress(setId) });
```

## Testing

Example test for progress integration:

```typescript
import { renderHook, waitFor } from "@testing-library/react";
import { useSubmitAnswers } from "@/lib/progress";

test("submitting answers updates progress", async () => {
  const { result } = renderHook(() => useSubmitAnswers());
  
  await act(async () => {
    await result.current.mutateAsync({
      setId: "set_1",
      answers: [{ cardId: "card_1", correct: true }]
    });
  });
  
  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
});
```

## Next Steps

1. **Add progress visualizations** - Charts showing learning trends over time
2. **Implement offline support** - Queue answers when offline, sync later
3. **Add achievements** - Badges for streaks, mastery milestones
4. **Create study reminders** - Notifications for due cards
5. **Build leaderboards** - Compare progress with friends

## Questions?

Check the following files for implementation details:
- `src/lib/api.ts` - API client and types
- `src/lib/progress.ts` - React Query hooks
- `src/components/study/study-with-progress.tsx` - Complete study example
