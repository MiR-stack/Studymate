# Study Modes Integration Fix

## Problem: Answers Not Updating Progress

### What Was Wrong

Your study modes were **NOT calling the backend API** to record answers. They only tracked progress locally in React component state, which meant:

- ❌ Answers recorded in browser only (lost on refresh)
- ❌ No spaced repetition calculations
- ❌ No progress tracking in database
- ❌ No review history
- ❌ No due cards management

### Root Cause

#### Flashcards Mode (`study.$setId.tsx`)
```typescript
// BEFORE - Only local state updates
const backward = () => {
  if (finished) return;
  showCard(tracking ? answer(session, "learning", options.sorting) : step(session, -1));
  // ❌ No API call!
};

const forward = () => {
  if (finished) return;
  showCard(tracking ? answer(session, "know", options.sorting) : step(session, 1));
  // ❌ No API call!
};
```

#### Learn Mode (`learn.$setId.tsx`)
```typescript
// BEFORE - Only local state updates
const moveOn = () => {
  if (!current || picked === null) return;
  setSession(answerLearn(session, picked === current.term));
  setPicked(null);
  window.scrollTo({ top: 0 });
  // ❌ No API call!
};
```

## What Was Fixed

### 1. Flashcards Mode Integration

**Added:**
- ✅ Import `useSubmitAnswers` hook
- ✅ State for session ID and answer buffering
- ✅ Timer to track response time per card
- ✅ Batch submission (every 5 answers)
- ✅ Automatic submission when session finishes

**New Code:**
```typescript
// Import the hook
import { useSubmitAnswers } from "@/lib/progress";

function StudyPage() {
  // Progress tracking state
  const [sessionId, setSessionId] = useState<string>();
  const [answerBuffer, setAnswerBuffer] = useState<Array<{ 
    cardId: string; 
    correct: boolean; 
    responseMs: number 
  }>>([]);
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const submitAnswers = useSubmitAnswers();

  // Reset timer when card changes
  const showCard = (next: typeof session) => {
    setSession(next);
    setFlipped(false);
    setHintShown(false);
    setAnswerStartTime(Date.now()); // ✅ Track response time
  };

  // Submit batch to backend
  const submitAnswersBatch = async (answers: typeof answerBuffer) => {
    if (answers.length === 0) return;

    try {
      const result = await submitAnswers.mutateAsync({
        setId,
        sessionId,
        answers: answers.map(a => ({
          cardId: cards[Number(a.cardId)]?.id || a.cardId,
          correct: a.correct,
          responseMs: a.responseMs,
        })),
      });

      if (!sessionId) {
        setSessionId(result.sessionId);
      }

      setAnswerBuffer([]);
    } catch (error) {
      console.error("Failed to submit answers:", error);
    }
  };

  // Record answer and batch submit
  const recordAnswer = async (cardId: string, correct: boolean) => {
    if (!tracking) return;

    const responseMs = Date.now() - answerStartTime;
    const newAnswer = { cardId, correct, responseMs };
    const newBuffer = [...answerBuffer, newAnswer];

    setAnswerBuffer(newBuffer);

    // Submit every 5 answers or at session end
    if (newBuffer.length >= 5 || session.position >= session.queue.length - 1) {
      await submitAnswersBatch(newBuffer);
    }
  };

  // Updated answer handlers
  const backward = async () => {
    if (finished) return;
    const result = tracking ? "learning" : undefined;
    if (currentId && result) {
      await recordAnswer(currentId, false); // ✅ Record to backend
    }
    showCard(tracking ? answer(session, "learning", options.sorting) : step(session, -1));
  };
  
  const forward = async () => {
    if (finished) return;
    const result = tracking ? "know" : undefined;
    if (currentId && result) {
      await recordAnswer(currentId, true); // ✅ Record to backend
    }
    showCard(tracking ? answer(session, "know", options.sorting) : step(session, 1));
  };

  // Submit remaining answers on finish
  useEffect(() => {
    if (finished && answerBuffer.length > 0) {
      submitAnswersBatch(answerBuffer);
    }
  }, [finished]);
}
```

### 2. Learn Mode Integration

**Added:**
- ✅ Import `useSubmitLearnAnswer` hook
- ✅ State for session ID
- ✅ Timer to track response time
- ✅ API call on every answer

**New Code:**
```typescript
// Import the hook
import { useSubmitLearnAnswer } from "@/lib/progress";

function LearnPage() {
  // Progress tracking
  const [sessionId, setSessionId] = useState<string>();
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const submitLearnAnswer = useSubmitLearnAnswer();

  const moveOn = async () => {
    if (!current || picked === null) return;
    
    const correct = picked === current.term;
    const responseMs = Date.now() - answerStartTime;

    // ✅ Submit answer to backend
    try {
      const result = await submitLearnAnswer.mutateAsync({
        setId,
        cardId: current.id,
        correct,
        sessionId,
        responseMs,
      });

      if (!sessionId) {
        setSessionId(result.sessionId);
      }
    } catch (error) {
      console.error("Failed to submit answer:", error);
      // Continue anyway - don't block user
    }

    setSession(answerLearn(session, correct));
    setPicked(null);
    setAnswerStartTime(Date.now()); // Reset for next card
    window.scrollTo({ top: 0 });
  };

  const continueLearning = () => {
    setSession(nextRound(session));
    setAnswerStartTime(Date.now()); // Reset timer
    window.scrollTo({ top: 0 });
  };
}
```

## How It Works Now

### Flashcards Flow
1. User clicks "Know" (✓) or "Still Learning" (✗)
2. `recordAnswer()` is called
3. Answer is added to buffer with response time
4. When buffer has 5 answers OR session finishes:
   - `submitAnswersBatch()` sends all buffered answers to `/api/study/answers`
   - Backend updates `cardProgress` table
   - Backend creates `reviewLog` entries
   - Backend returns intervals and due dates
5. React Query automatically refetches progress data
6. UI shows updated progress

### Learn Mode Flow
1. User picks an answer
2. User clicks "Continue"
3. `moveOn()` calculates response time
4. Calls `/api/study/${setId}/learn/answer` immediately
5. Backend updates progress
6. Next card is shown

## Benefits

### ✅ Now Working:
- **Spaced Repetition** - Cards scheduled based on SM-2 algorithm
- **Progress Tracking** - See mastered vs learning cards
- **Review History** - Complete audit trail
- **Due Cards** - Know what needs review
- **Statistics** - Accuracy, streaks, review counts
- **Cross-Device** - Progress syncs across devices

### Performance Optimizations:
- **Batch Submission** - Reduces API calls by 5x in flashcards mode
- **Async Operations** - Non-blocking, smooth UX
- **Error Handling** - Failed submissions don't break the flow
- **Session Continuity** - Reuses session ID across answers

## Testing

### To Verify It's Working:

1. **Study some flashcards:**
```bash
# Go to a study set
# Click "Know" on 5 cards
# Check browser console - should see no errors
```

2. **Check progress API:**
```javascript
// In browser console:
await fetch('/api/progress/summary', {
  headers: { Authorization: 'Bearer YOUR_TOKEN' }
}).then(r => r.json())

// Should show updated totalReviews, dueCards, etc.
```

3. **Check database:**
```sql
-- Should have new entries
SELECT * FROM card_progress WHERE user_id = 'your_user_id';
SELECT * FROM review_logs WHERE user_id = 'your_user_id' ORDER BY reviewed_at DESC LIMIT 10;
```

4. **Learn mode:**
```bash
# Go to Learn mode for a set
# Answer 10 questions
# Check progress summary - should show 10 more reviews
```

## Important Notes

### Tracking Toggle
- Progress is **only recorded when "Track progress" is ON**
- When browsing mode is active, no API calls are made
- This matches user expectations (browsing = no consequences)

### Session Management
- Session ID is preserved throughout a study session
- New study session = new session ID
- This groups answers for analytics

### Error Handling
- Failed API calls don't block user progress
- Answers stay in buffer for retry (flashcards)
- Errors logged to console for debugging

### Response Time Tracking
- Timer starts when card is shown
- Resets on next card
- Sent to backend for speed analytics

## Migration Notes

### No Data Loss
- Existing local study sessions still work
- No breaking changes to UI/UX
- Purely additive functionality

### Backward Compatible
- If API fails, study mode continues to work
- Local state tracking remains functional
- Graceful degradation

## Future Enhancements

Consider adding:
- **Offline Queue** - Store answers locally when offline, sync later
- **Retry Logic** - Auto-retry failed submissions
- **Progress Indicators** - Show "Saving..." feedback
- **Optimistic Updates** - Update UI before backend confirms
- **Undo Support** - Allow users to change their answer

## Questions?

Check these files for implementation:
- `src/routes/_authenticated/study.$setId.tsx` - Flashcards integration
- `src/routes/_authenticated/learn.$setId.tsx` - Learn mode integration
- `src/lib/progress.ts` - React Query hooks
- `src/lib/api.ts` - API client methods
