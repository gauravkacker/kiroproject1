# Token Display Feature - Architecture & Requirements

## Overview
The token display feature allows the patient view page to display the current patient's token number when a doctor calls them from either the doctor panel or appointments module.

## How It Works

### 1. Call Flow
When a patient is called from **doctor panel** or **appointments module**:
1. A NEW queue item is created (never reuse old ones)
2. Queue item uses the **appointment's token number** (not random)
3. Two localStorage keys are set:
   - `doctorPanelCurrentPatient` = patient ID
   - `doctorPanelCalledQueueItemId` = queue item ID
4. Custom event `tokenCalled` is dispatched
5. Database is saved to localStorage

### 2. Patient View Display
The patient view page:
1. Polls every 500ms
2. Reloads database from localStorage via `db.reloadFromStorage()`
3. Checks for both localStorage keys
4. Displays token if both keys exist and queue item is found
5. Shows "WAIT" if either key is missing

### 3. Clearing Token
When doctor ends case or closes patient:
1. `handleResetPanel()` is called
2. Both localStorage keys are removed
3. Patient view detects missing keys and shows "WAIT"

## Critical Implementation Details

### DO NOT CHANGE:
- ✅ Always create NEW queue item (don't reuse)
- ✅ Use appointment.tokenNumber (not random)
- ✅ Set BOTH localStorage keys: `doctorPanelCurrentPatient` AND `doctorPanelCalledQueueItemId`
- ✅ Dispatch `tokenCalled` custom event
- ✅ Call `db.reloadFromStorage()` in patient view polling
- ✅ Check for BOTH keys before displaying token

### Files Involved:
- `src/app/doctor-panel/page.tsx` - handleCallPatient() function
- `src/app/appointments/page.tsx` - handleCallPatient() function
- `src/app/queue/patient-view/page.tsx` - loadQueueData() function
- `src/lib/db/database.ts` - reloadFromStorage() method

## Future Changes
If modifying any of these files:
1. Ensure queue item creation always uses appointment.tokenNumber
2. Ensure both localStorage keys are set together
3. Ensure patient view reloads database from localStorage
4. Test token display from both call buttons
5. Test token clears when doctor panel is emptied

## Testing Checklist
- [ ] Call patient from doctor panel → token displays
- [ ] Call patient from appointments → token displays
- [ ] Token displays on different browser tab
- [ ] Token clears when doctor ends case
- [ ] Token clears when doctor closes patient via X button
- [ ] Manual browser refresh shows token
- [ ] No console errors
