# Due Review Feature - End-to-End Test Plan

## Overview

This document outlines the testing procedure for the "Review All Due Cards" feature, which combines due cards from multiple sets into a temporary study session.

## Test Environment Setup

### Prerequisites

1. Backend API running (`api` directory)
2. Client application running (`client` directory)
3. User account with authentication
4. Multiple sets created with cards
5. Some cards with existing progress (reviewed at least once)

### Test Data Setup

You need:

- **At least 3 different sets** with cards
- **At least 10-15 cards total** across all sets
- **Some cards already reviewed** so they have progress tracking
- **Some cards with due dates in the past** (to appear in due review)

## Test Scenarios

### 1. **Initial State - No Due Cards**

**Steps:**

1. Log into the application
2. Navigate to home page
3. Look at the Jump Back carousel

**Expected Result:**

- If no cards are due, the special "Review Due Cards" card should not appear in the carousel
- Only regular set cards are shown
- Attempting to navigate to `/study/due-review` manually should show "No cards are due for review right now. Great work!"

---

### 2. **Display Due Cards Count**

**Steps:**

1. Create card progress with past due dates (or wait for cards to become due)
2. Navigate to home page
3. Observe the Jump Back carousel

**Expected Result:**

- Each regular set card shows individual reviewed count (e.g., "0 of 10 reviewed")
- Each regular set card shows due count (e.g., "5 due")
- A special "Review Due Cards" card appears as the **first item** in the carousel
- The special card displays:
  - Clock icon
  - Total due count in a large badge (e.g., "15")
  - Text: "15 cards ready for review"
  - "Start Review" button
- The card has a gradient background to distinguish it from regular set cards

---

### 3. **Launch Due Review Session**

**Steps:**

1. Click anywhere on the "Review Due Cards" card in the carousel (the entire card is clickable)
2. Observe the navigation and loading

**Expected Result:**

- Navigate to `/study/due-review` route
- Page loads with all due cards from all sets combined
- Header shows "Due Review" label
- Counter shows "1 / 15" format
- Progress bar initializes at 0%

---

### 4. **Due Review - Basic Navigation**

**Steps:**

1. In due review session, observe the initial card
2. Click the card to flip it
3. Click the right button (Know/✓) to mark as known
4. Continue through several cards using keyboard shortcuts (Space to flip, Arrow keys to navigate)

**Expected Result:**

- Cards flip on click or spacebar
- Right button (✓) marks card as "Know" and advances
- Left button (✗) marks card as "Still Learning"
- Position counter increments (e.g., "1 / 15" → "2 / 15" → "3 / 15")
- Progress bar fills accordingly

---

### 5. **Due Review - Progress Tracking**

**Steps:**

1. Answer 5-6 cards (mix of "Know" and "Still Learning")
2. Observe the counters at the top of the page

**Expected Result:**

- "Still learning" counter increases when clicking left button (✗)
- "Know" counter increases when clicking right button (✓)
- Counters update in real-time
- Answers are batched and submitted every 5 cards (check network tab)

---

### 6. **Due Review - Multi-Set Submission**

**Steps:**

1. Continue answering cards from different sets
2. After 5+ cards, check the Network tab in browser DevTools
3. Look for POST requests to `/api/study/:setId/answers`

**Expected Result:**

- Multiple POST requests, one per set
- Each request contains only cards from that specific set
- Request payload includes:
  - `sessionId` (optional on first batch)
  - `answers` array with `cardId`, `correct`, `responseMs`
- Responses return updated progress

---

### 7. **Due Review - Completion**

**Steps:**

1. Complete all cards in the due review session
2. Observe the completion screen

**Expected Result:**

- Completion message: "Great job! You've reviewed all due cards."
- Summary shows:
  - "Know" count with green styling
  - "Still learning" count with yellow/warning styling
- Three action buttons appear:
  - "Keep reviewing X cards" (if any marked as "Still Learning")
  - "Restart Review"
  - "Back to home"

---

### 8. **Due Review - Continue with Learning Cards**

**Steps:**

1. After completing a session with some "Still Learning" cards
2. Click "Keep reviewing X cards" button

**Expected Result:**

- Session restarts with only the "Still Learning" cards
- Counter resets to show correct total (e.g., "1 / 5")
- Progress bar resets
- Can review until all cards are marked as "Know"

---

### 9. **Due Review - Restart Session**

**Steps:**

1. Complete a due review session
2. Click "Restart Review" button

**Expected Result:**

- Session restarts from the beginning
- All cards included again
- Counters reset to 0
- `sessionId` is cleared (new session starts)
- Previous answers remain saved in backend

---

### 10. **Due Review - Backend Progress Update**

**Steps:**

1. Complete a due review session
2. Navigate back to home
3. Check individual set progress
4. Navigate to a specific set's flashcard page

**Expected Result:**

- Jump Back carousel reflects updated reviewed counts
- Due counts decrease for sets whose cards were reviewed
- Individual set progress shows:
  - Updated review count per card
  - Updated due dates
  - Updated mastery levels
- Progress persists across page refreshes

---

### 11. **Due Review - Toggle Track Progress**

**Steps:**

1. In due review session, turn off "Track progress" toggle
2. Navigate through cards using arrow buttons
3. Turn "Track progress" back on

**Expected Result:**

- When off:
  - Buttons show ← and → arrows instead of ✗ and ✓
  - Counters ("Still learning", "Know") are hidden
  - Navigation is browse-only
  - No backend submissions occur
- When on:
  - Buttons revert to ✗ and ✓
  - Counters reappear
  - Backend tracking resumes

---

### 12. **Due Review - Options Menu**

**Steps:**

1. Click the Settings (⚙️) button in header
2. Test each option:
   - Change sorting (Basic, Smart, Spaced repetition)
   - Toggle "Front: Term" / "Front: Definition"
   - Toggle "Show both sides"
   - Toggle "Text to speech"
   - Toggle "Starred only"

**Expected Result:**

- Options persist during session
- Front/Back swap correctly when toggled
- Both sides mode shows both simultaneously
- Text to speech reads the current content
- "Starred only" filters to starred cards (if any exist)

---

### 13. **Due Review - Shuffle & Undo**

**Steps:**

1. Click the Shuffle (🔀) button
2. Note the new card order
3. Answer a few cards
4. Click the Undo (↶) button

**Expected Result:**

- Shuffle button highlights when active
- Card order randomizes when clicked
- Undo button disabled initially
- Undo reverses the last action (goes back one card)
- Can undo multiple times up to the beginning

---

### 14. **Due Review - Keyboard Shortcuts**

**Steps:**

1. Use keyboard during due review:
   - **Space**: Flip card
   - **Left Arrow**: Previous/Still Learning
   - **Right Arrow**: Next/Know

**Expected Result:**

- All shortcuts work as expected
- Shortcuts don't interfere with dialogs or menus when open

---

### 15. **Due Review - Error Handling**

**Steps:**

1. With Network DevTools open, start a due review session
2. Throttle or block network
3. Submit answers
4. Observe error handling

**Expected Result:**

- Failed submissions log errors to console
- User experience continues (no crash)
- Answers remain in buffer
- Toast notification may appear for error (if implemented)

---

### 16. **Due Review - Empty State Handling**

**Steps:**

1. Review all due cards
2. Navigate back to home
3. Click "Review all due cards" again (if still visible)

**Expected Result:**

- Route shows "No cards are due for review right now. Great work!"
- "Back to home" button is available
- No errors in console

---

### 17. **Due Review - Cross-Set Data Integrity**

**Steps:**

1. After completing a due review session
2. Check each individual set's progress via:
   - GET `/api/progress/sets/:setId`
3. Verify card progress matches what was submitted

**Expected Result:**

- Each card's progress updated correctly in its parent set
- Review counts incremented
- Due dates updated based on SRS algorithm
- No data corruption or cross-contamination between sets

---

## API Endpoints to Verify

### Used by Due Review Feature:

- `GET /api/progress/due` - Fetch all due cards
- `GET /api/sets/:setId` - Fetch card details for each set
- `POST /api/study/:setId/answers` - Submit answers per set
- `GET /api/progress/sets/:setId` - Verify updated progress

### Sample API Calls:

```bash
# Get all due cards
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/progress/due

# Get due cards for specific set
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/progress/due?setId=SET_ID

# Submit answers for a set
curl -X POST \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "optional-session-id",
    "answers": [
      {"cardId": "card1", "correct": true, "responseMs": 2500},
      {"cardId": "card2", "correct": false, "responseMs": 1800}
    ]
  }' \
  http://localhost:3000/api/study/SET_ID/answers
```

---

## Known Issues & Edge Cases

### Edge Cases to Test:

1. **Single card due** - Does the feature work with only 1 card?
2. **Very large due count** - What happens with 100+ due cards?
3. **Mixed set sizes** - Some sets with 2 cards, others with 50
4. **Network interruption** - Mid-session network drop
5. **Browser refresh** - Refresh during session (session should restart)
6. **Concurrent sessions** - Open multiple tabs with due review

### Potential Issues to Watch:

- ⚠️ **Answer batching** - Ensure last batch submits on completion
- ⚠️ **Session ID management** - Should persist within a session
- ⚠️ **Card ID mapping** - Array index vs actual card IDs (critical!)
- ⚠️ **Set ID grouping** - Answers must go to correct sets
- ⚠️ **Due date calculation** - Backend SRS algorithm accuracy

---

## Success Criteria

The feature is considered working correctly if:

- ✅ All due cards load without errors
- ✅ Cards from multiple sets combine correctly
- ✅ Progress tracking updates in real-time
- ✅ Answer submissions grouped by set work correctly
- ✅ Completion screen shows accurate statistics
- ✅ Backend progress reflects all submitted answers
- ✅ No data integrity issues across sets
- ✅ UI remains responsive throughout
- ✅ Keyboard shortcuts work as expected
- ✅ All options (shuffle, undo, track progress) function correctly

---

## ✅ Critical Bug Fixed

### Card ID Mapping (RESOLVED)

**Issue:**
The initial implementation used array indices as card IDs:

```typescript
// In DueReviewPage component
const allIds = cards.map((_, index) => String(index)); // ❌ Using array indices
```

This created IDs like `["0", "1", "2", ...]` instead of using actual card IDs.

**Fix Applied:**

```typescript
// Fixed to use actual card IDs:
const allIds = cards.map((card) => card.id); // ✅ Fixed!

// And updated the card lookup:
const current = currentId === undefined ? undefined : cards.find((c) => c.id === currentId); // ✅ Fixed!
```

**Result:**
This ensures consistent ID usage throughout the session, fixing issues with:

- Card lookups during the session
- Starring functionality
- Undo operations
- Backend submission accuracy

---

## UI Update: Card Instead of Button

The due review feature now appears as a **special card at the beginning of the carousel** instead of a button above it.

**Changes:**

- Added `DueReviewCard` component with gradient background and clock icon
- Card displays total due count prominently
- Entire card is clickable to start the review session
- Only appears when `totalDueCards > 0`
- Automatically inserted as first item in carousel

**Benefits:**

- More visual prominence and consistency with carousel items
- Better integration with carousel navigation (arrows, dots)
- Clearer call-to-action with larger clickable area

---

## Test Checklist

Use this checklist during testing:

- [ ] No due cards state works (special card doesn't appear)
- [ ] Special "Review Due Cards" card appears as first carousel item
- [ ] Due cards count displays correctly on the special card
- [ ] Clicking the card launches the review session
- [ ] Session launches successfully
- [ ] Card flipping works (click & keyboard)
- [ ] Progress counters update correctly
- [ ] Answer batching submits every 5 cards
- [ ] Multi-set submission groups answers correctly
- [ ] Completion screen shows accurate stats
- [ ] "Keep reviewing" continues with learning cards
- [ ] Restart resets session properly
- [ ] Backend progress updates persist
- [ ] Track progress toggle works
- [ ] All options menu items function
- [ ] Shuffle randomizes order
- [ ] Undo reverses actions
- [ ] Keyboard shortcuts work
- [ ] Error handling doesn't crash app
- [ ] Empty state displays correctly
- [ ] Cross-set data integrity maintained
- [x] **Card ID mapping bug fixed!**

---

## Next Steps After Testing

1. ~~**Fix the card ID mapping bug**~~ ✅ Fixed!
2. Test the special carousel card appearance and interaction
3. Add error toast notifications for failed submissions
4. Consider adding a loading skeleton while due cards load
5. Add optimistic UI updates for starring
6. Implement offline support or queue for failed submissions
7. Add analytics tracking for feature usage
8. Consider adding a "due cards history" view

---

**Last Updated:** December 26, 2026  
**Feature Status:** ✅ Implementation complete with bug fix and UI improvements  
**Documentation:** See `DUE_REVIEW_FEATURE.md` for implementation details
