# Implementation Plan

## Phase 1: Exploration - Surface the Bug

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Licensing Module Visible to Non-Admin Users
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope the property to concrete failing case(s) to ensure reproducibility
  - Test implementation details from Bug Condition in design:
    - Test that licensing navigation item is NOT visible in sidebar for receptionist users
    - Test that licensing navigation item is NOT visible in sidebar for pharmacist users
    - Test that `/admin/software-delivery` page redirects or denies access for receptionist users
    - Test that `/admin/software-delivery` page redirects or denies access for pharmacist users
  - The test assertions should match the Expected Behavior Properties from design
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found to understand root cause:
    - Licensing item visible in sidebar for non-admin users
    - `/admin/software-delivery` page loads without redirect for non-admin users
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3_

## Phase 2: Preservation - Verify Existing Behavior

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Admin Access and Other Modules Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy inputs (admin users and other modules)
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements:
    - Doctor/admin users continue to see licensing module in sidebar
    - Doctor/admin users can access `/admin/software-delivery` directly
    - All other modules display correctly for authorized users
    - Sidebar functionality (collapse, profile, logout) works for all users
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

## Phase 3: Implementation - Apply the Fix

- [-] 3. Fix licensing module visibility

  - [x] 3.1 Implement the fix
    - Add `moduleId: 'licensing'` to the licensing navigation item in `src/components/layout/SidebarComponent.tsx`
    - This ensures the licensing item participates in role-based filtering logic
    - Add route protection to `src/app/admin/software-delivery/page.tsx`:
      - Add useEffect hook to check current user's role on component mount
      - Redirect non-admin users (receptionist, pharmacist) to home page or 403 access denied page
      - Show loading state while checking permissions to prevent flash of content
      - Only render dashboard content if user is authenticated and has admin/doctor role
    - _Bug_Condition: isBugCondition(user) where user.role IN ['receptionist', 'pharmacist']_
    - _Expected_Behavior: Licensing module hidden from non-admin users AND direct URL access blocked_
    - _Preservation: Admin users continue to see licensing module AND all other modules display correctly_
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Licensing Module Hidden from Non-Admin Users
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1, 2.2_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Admin Access and Other Modules Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 4. Checkpoint - Ensure all tests pass
  - Verify all exploration tests pass (confirms bug is fixed)
  - Verify all preservation tests pass (confirms no regressions)
  - Verify no console errors in browser
  - Test licensing module visibility from both doctor panel and appointments module
  - Test token display continues to work correctly
  - Ensure all tests pass, ask the user if questions arise
