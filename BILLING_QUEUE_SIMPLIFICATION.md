# Billing Queue Simplification

## Overview
Simplified the billing queue workflow by removing the separate "completed" tab and instead showing completed items at the bottom of the single queue list with a disabled/grayed-out appearance.

## Changes Made

### 1. Removed Completed Tab State
- Removed `completedItems` state variable
- Now using single `queueItems` array that contains both active and completed items
- Removed `setCompletedItems` state setter

### 2. Updated Queue Loading Logic
**File: `src/app/billing/page.tsx` (loadQueue function)**

Changed item separation and sorting:
- Active items (status: 'pending' or 'paid') appear at the top, sorted newest first
- Completed items (status: 'completed') appear at the bottom, sorted newest first
- All items in single `queueItems` array

```typescript
// Before: Two separate arrays
setQueueItems(enrichItems(sortByDateDesc(pending)));
setCompletedItems(enrichItems(sortByDateDesc(completed)));

// After: Single array with active items first, then completed
const sortedItems = [
  ...enrichedActive.sort(...),
  ...enrichedCompleted.sort(...)
];
setQueueItems(sortedItems);
```

### 3. Updated Tab Navigation
**File: `src/app/billing/page.tsx` (tab buttons)**

- Removed "Completed" tab button
- Updated "Pending" tab label to show counts: "Billing Queue (X active, Y completed)"
- Kept "Pending Fee/Bill" and "Fee/Bill History" tabs

### 4. Updated Button Logic
**File: `src/app/billing/page.tsx` (button rendering)**

- "Done" button: Shows for items with status='paid' when both fee and bill are paid
  - Clicking "Done" sets status to 'completed' and moves item to bottom
- "Reopen" button: Shows for items with status='completed'
  - Clicking "Reopen" sets status back to 'pending' and moves item to top

### 5. Visual Styling
**File: `src/app/billing/page.tsx` (Card rendering)**

- Completed items have grayed-out appearance: `bg-gray-50 opacity-60`
- Active items have normal appearance
- Makes it visually clear which items are completed

### 6. Simplified Functions
**File: `src/app/billing/page.tsx`**

- `handleComplete()`: Updates status to 'completed' and calls loadQueue()
- `handleReopen()`: Updates status back to 'pending' and calls loadQueue()
- `areBothPaid()`: Checks if both fee and bill are paid (unchanged logic)

## Benefits

1. **Simpler UI**: Single list instead of tab switching
2. **Better UX**: No need to click "Done" button twice - single click moves item to bottom
3. **Visual Clarity**: Completed items are visually distinct (grayed out)
4. **Easier Workflow**: All items visible in one place, completed items at bottom for reference
5. **Reduced State**: One array instead of two

## User Workflow

1. Patient arrives → Item appears at top of queue
2. Fee and bill are paid → "Done" button appears
3. Click "Done" → Item moves to bottom with grayed-out appearance
4. If needed, click "Reopen" → Item moves back to top

## Testing Checklist

- [ ] Items with both fee and bill paid show "Done" button
- [ ] Clicking "Done" moves item to bottom
- [ ] Completed items appear grayed out
- [ ] Completed items show "Reopen" button
- [ ] Clicking "Reopen" moves item back to top
- [ ] Tab count shows correct active/completed numbers
- [ ] Other tabs (Pending Fee/Bill, History) still work
