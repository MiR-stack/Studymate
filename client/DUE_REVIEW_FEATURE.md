# Due Review Feature - Temporary Combined Study Session

## Feature Overview

A special "Review Due Cards" card appears at the beginning of the Jump Back carousel, creating a temporary combined study session with all due cards across all recent sets. This allows users to efficiently review everything that needs attention in one session.

## How It Works

### 1. Due Review Card in Carousel

A special card appears as the **first item** in the carousel when there are due cards:

```typescript
// In JumpBackCarousel component
const carouselItems =
  totalDueCards > 0 ? [{ id: "due-review-card", isDueReviewCard: true }, ...sets] : sets;
```

The card displays:

- **Clock icon** indicating time-sensitive content
- **Large number badge** showing total due cards
- **Title**: "Review Due Cards"
- **Description**: "X cards ready for review"
- **Action button**: "Start Review"
- **Styling**: Gradient background with primary color to stand out

### 2. Due Count Calculation

Each set now tracks its due cards:

```typescript
const toJumpBack = async (item, getProgress) => {
  const progress = await getProgress(item.id);
  const now = Date.now();

  // Count cards due for review
  const dueCount = progress.filter((p) => p.dueAt && p.dueAt <= now).length;

  return {
    id: item.id,
    title: item.title,
    reviewed: progress.filter((p) => p.reviewCount > 0).length,
    total: item.cardCount,
    dueCount, // ✅ New field
  };
};
```

### 3. Special Route for Combined Review

**Route**: `/study/due-review`

**Loader Logic**:

1. Fetches all due cards across all sets via `/api/progress/due`
2. Groups due cards by set ID
3. Fetches full card details from each set
4. Combines all due cards into a single temporary study session

```typescript
loader: async () => {
  // Get all due cards
  const dueCards = await api.getDueCards();

  // Get unique set IDs
  const setIds = [...new Set(dueCards.map((c) => c.setId))];

  // Fetch all sets
  const setsData = await Promise.all(setIds.map((setId) => api.getSet(setId)));

  // Build combined card list
  const cards = [];
  setsData.forEach(({ setId, set }) => {
    const dueCardIds = new Set(dueCards.filter((c) => c.setId === setId).map((c) => c.cardId));

    set.cards.forEach((card) => {
      if (dueCardIds.has(card.id)) {
        cards.push({
          id: card.id,
          setId,
          term: card.term.text,
          definition: card.definition.text,
        });
      }
    });
  });

  return { cards, dueCount: dueCards.length };
};
```

### 4. Answer Submission

Since cards come from multiple sets, answers are grouped by setId before submission:

```typescript
const submitAnswersBatch = async (answers) => {
  // Group answers by setId
  const answersBySet = new Map();
  answers.forEach((answer) => {
    const card = cards[Number(answer.cardId)];
    const setAnswers = answersBySet.get(card.setId) || [];
    setAnswers.push({ ...answer, cardId: card.id });
    answersBySet.set(card.setId, setAnswers);
  });

  // Submit answers for each set
  for (const [setId, setAnswers] of answersBySet.entries()) {
    await submitAnswers.mutateAsync({
      setId,
      sessionId,
      answers: setAnswers,
    });
  }
};
```

## User Experience

### Before:

```
Home page shows:
- Set A: 5 due cards
- Set B: 8 due cards
- Set C: 3 due cards

User must:
1. Open Set A
2. Review 5 cards
3. Go back home
4. Open Set B
5. Review 8 cards
6. Go back home
7. Open Set C
8. Review 3 cards
❌ 3 separate sessions, lots of navigation
```

### After:

```
Home page shows:
- "16 Review all due cards now" button

User clicks button:
→ Opens single session with all 16 due cards
→ Reviews all cards from all sets in one go
→ Progress tracked per set automatically
✅ One efficient session
```

## UI Components

### Jump Back Carousel Button

```tsx
{
  totalDueCards > 0 && (
    <div className="mb-4">
      <button
        onClick={onReviewDueCards}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary-foreground/20 px-2 text-xs font-bold">
          {totalDueCards}
        </span>
        Review all due cards now
      </button>
    </div>
  );
}
```

**Badge Design**:

- Shows total number of due cards
- Prominent primary button
- Positioned above carousel

### Due Review Page Header

```tsx
<header>
  <div>
    <span>Due Review</span>
  </div>
  <div>
    <p>
      {position} / {total}
    </p>
    <h1>{dueCount} cards due</h1>
  </div>
</header>
```

**Features**:

- Shows "Due Review" label
- Displays progress (current / total)
- Shows total due count

## Example Flow

### Scenario: User with Multiple Sets

```typescript
// User's recent sets with progress
{
  sets: [
    {
      id: "set_1",
      title: "Spanish Verbs",
      total: 50,
      reviewed: 30,
      dueCount: 12, // 12 cards due
    },
    {
      id: "set_2",
      title: "French Vocab",
      total: 40,
      reviewed: 25,
      dueCount: 8, // 8 cards due
    },
    {
      id: "set_3",
      title: "German Phrases",
      total: 30,
      reviewed: 20,
      dueCount: 5, // 5 cards due
    },
  ];
}

// Total due cards: 12 + 8 + 5 = 25
// Button shows: "25 Review all due cards now"
```

### Click Flow:

1. **User clicks button** → Navigate to `/study/due-review`
2. **Loader runs**:
   - Fetches all due cards
   - Loads cards from Set 1 (12 cards)
   - Loads cards from Set 2 (8 cards)
   - Loads cards from Set 3 (5 cards)
   - Combines into single list (25 cards)
3. **Study session starts** with all 25 cards
4. **User reviews cards**:
   - Card 1-12: from Spanish Verbs
   - Card 13-20: from French Vocab
   - Card 21-25: from German Phrases
5. **Answers submitted** grouped by set
6. **Progress updated** in each set's database records

## Data Structure

### StudySet Type (Updated)

```typescript
export type StudySet = {
  id: string;
  title: string;
  reviewed: number;
  total: number;
  dueCount?: number; // ✅ New field
};
```

### Combined Card Type

```typescript
type CombinedCard = {
  id: string; // Original card ID
  setId: string; // Which set it belongs to
  term: string;
  definition: string;
  starred?: boolean;
};
```

### Answer Grouping

```typescript
// Answers submitted by user
[
  { cardId: "card_1", correct: true, responseMs: 2000 },
  { cardId: "card_2", correct: false, responseMs: 3000 },
  { cardId: "card_3", correct: true, responseMs: 1500 },
]

// Grouped by setId before submission
{
  "set_1": [
    { cardId: "card_1", correct: true, responseMs: 2000 },
    { cardId: "card_3", correct: true, responseMs: 1500 },
  ],
  "set_2": [
    { cardId: "card_2", correct: false, responseMs: 3000 },
  ]
}
```

## Edge Cases

### 1. No Due Cards

```typescript
// Button hidden
totalDueCards === 0
→ No button shown
```

### 2. Single Set with Due Cards

```typescript
// Works the same as multiple sets
totalDueCards === 5 (all from one set)
→ Button shows "5 Review all due cards now"
→ Creates session with 5 cards from one set
```

### 3. Set Load Failure

```typescript
try {
  const set = await api.getSet(setId);
  return { setId, set };
} catch (error) {
  console.error(`Failed to load set ${setId}:`, error);
  return null; // ✅ Skip this set, continue with others
}
```

### 4. All Cards Reviewed

```typescript
// After finishing all due cards
finished === true
→ Shows completion screen
→ Buttons: "Restart Review" | "Back to home"
```

### 5. Navigation Away

```typescript
// User closes before finishing
→ Answers in buffer are submitted
→ Progress is saved
→ Next time, only unreviewed cards are due
```

## API Endpoints Used

### 1. Get All Due Cards

```
GET /api/progress/due
Response: [
  {
    cardId: "card_123",
    setId: "set_abc",
    dueAt: 1734500000000,
    level: 2,
    reviewCount: 5
  }
]
```

### 2. Get Set Details

```
GET /api/sets/:setId
Response: {
  id: "set_abc",
  title: "Spanish Verbs",
  cards: [{ id, term, definition, ... }]
}
```

### 3. Submit Answers

```
POST /api/study/answers
Body: {
  setId: "set_abc",
  sessionId: "sess_xyz",
  answers: [
    { cardId: "card_123", correct: true, responseMs: 2000 }
  ]
}
```

## Performance Considerations

### Load Time:

```
Due cards: 25 total across 3 sets

API Calls:
1. GET /api/progress/due (all due cards) - 200ms
2. GET /api/sets/set_1 (set 1 details) - 150ms
3. GET /api/sets/set_2 (set 2 details) - 150ms
4. GET /api/sets/set_3 (set 3 details) - 150ms

Total: ~650ms (parallel fetching of sets)
```

### Optimization:

- Sets fetched in parallel with `Promise.all()`
- Failed sets don't block others
- Cards cached by TanStack Router

## Benefits

### For Users:

✅ **Efficient Review** - All due cards in one session
✅ **Less Navigation** - No switching between sets
✅ **Clear Priority** - Focus on what's due
✅ **Time Saving** - Batch review is faster
✅ **Better Focus** - Single session, no context switching

### For Learning:

✅ **Spaced Repetition** - Due cards get timely review
✅ **Mixed Practice** - Cards from different sets interleaved
✅ **Progress Tracking** - Each set's progress updates correctly
✅ **Motivation** - See total due count decrease

## Testing

### Manual Test:

1. **Setup**: Study multiple sets, make some cards due
2. **Home Page**: Check button appears with correct count
3. **Click Button**: Opens due review session
4. **Study**: Review all due cards
5. **Verify**: Progress updates in each set
6. **Return Home**: Button disappears (no more due cards)

### Test Scenarios:

**Scenario 1: Normal Flow**

```
3 sets with due cards (5, 8, 3)
→ Button shows "16 Review all due cards now"
→ Session has 16 cards
→ All cards can be reviewed
→ Progress saves correctly
```

**Scenario 2: Error Handling**

```
One set fails to load
→ Other sets still work
→ User can review available due cards
→ No crash or error screen
```

**Scenario 3: Empty State**

```
No due cards
→ Button doesn't appear
→ Direct navigation to /study/due-review shows "No cards due"
```

## Future Enhancements

Consider adding:

- **Preview**: Show which sets the due cards come from
- **Filtering**: "Review only Set A and Set B"
- **Sorting**: Group by set, or by difficulty
- **Estimates**: "~15 minutes to review all"
- **Daily Goal**: "Review 20 cards to reach daily goal"
- **Streak**: "Review now to maintain 5-day streak"
- **Smart Scheduling**: "Best time to review: 3pm"

## Files Modified

1. **`client/src/components/home/jump-back-carousel.tsx`**
   - Added `dueCount` to `StudySet` type
   - Added `onReviewDueCards` callback prop
   - Added button UI above carousel
   - Calculate total due cards

2. **`client/src/routes/_authenticated/home.tsx`**
   - Import `useNavigate`
   - Calculate due count per set in `toJumpBack`
   - Add `handleReviewDueCards` function
   - Pass handler to carousel

3. **`client/src/routes/_authenticated/study.due-review.tsx`** ✨ **NEW**
   - Complete due review page
   - Combined card loading logic
   - Grouped answer submission
   - Progress tracking per set

## Migration

### No Breaking Changes:

✅ Existing carousel works without button
✅ `dueCount` is optional field
✅ Button only shows when cards are due
✅ All existing features still work

### Backward Compatible:

✅ Old sessions unaffected
✅ Normal study modes work as before
✅ No database changes

## Questions?

The due review feature is complete! Users can now efficiently review all their due cards in one focused session. 🎯
