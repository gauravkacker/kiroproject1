# Licensing Module Visibility Bugfix Design

## Overview

The licensing module is currently visible to all user types in the sidebar navigation and accessible via direct URL, but it should only be accessible to doctor (admin) users. This is an internal-only module that manages software licensing and should not be exposed to non-admin users like receptionists and pharmacists. The fix involves two layers of protection: (1) hiding the licensing navigation item from non-admin users in the sidebar, and (2) adding route protection to prevent direct URL access to `/admin/software-delivery` for non-admin users.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when a non-admin user (receptionist, pharmacist) logs in or attempts to access the licensing module
- **Property (P)**: The desired behavior when the bug condition is met - the licensing module should not be visible in the sidebar and direct URL access should be blocked
- **Preservation**: Existing behavior for admin users and other modules that must remain unchanged by the fix
- **SidebarComponent**: The React component in `src/components/layout/SidebarComponent.tsx` that renders the navigation sidebar with all module links
- **software-delivery page**: The main licensing dashboard at `src/app/admin/software-delivery/page.tsx` that displays licensing management options
- **getCurrentUser()**: Function in `src/lib/permissions.ts` that retrieves the current logged-in user from localStorage
- **user.role**: The role property of the user object that can be 'admin', 'doctor', 'receptionist', or 'pharmacist'

## Bug Details

### Bug Condition

The bug manifests when a non-admin user (receptionist or pharmacist) logs into the system. The licensing module is either not correctly filtering navigation items based on user role, or the route is not protected from direct URL access.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type User
  OUTPUT: boolean
  
  RETURN input.role IN ['receptionist', 'pharmacist']
         AND (licensingItemVisibleInSidebar(input) OR canAccessSoftwareDeliveryRoute(input))
END FUNCTION
```

### Examples

- **Example 1 - Sidebar Visibility**: A receptionist logs in and sees the "Licensing" link in the sidebar navigation alongside other modules. Expected: The licensing link should not appear.
- **Example 2 - Direct URL Access**: A pharmacist navigates directly to `/admin/software-delivery` in the browser address bar and the page loads without any access restrictions. Expected: The page should redirect to a login page or show an access denied message.
- **Example 3 - Admin Access (Correct)**: A doctor (admin) logs in and sees the "Licensing" link in the sidebar. Expected: The link should appear and be clickable.
- **Example 4 - Admin Direct Access (Correct)**: A doctor navigates to `/admin/software-delivery` and the page loads normally. Expected: The page should load and display the licensing dashboard.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Doctor (admin) users must continue to see the licensing module in the sidebar navigation
- Doctor (admin) users must continue to be able to access `/admin/software-delivery` and all sub-routes
- All other modules (Patients, Appointments, Queue, etc.) must continue to display for all authorized users
- Non-admin users must continue to see all modules they have permissions for
- Sidebar collapse/expand functionality must continue to work
- User profile section and logout button must continue to work for all users
- License info display in the sidebar must continue to work for all users

**Scope:**
All inputs that do NOT involve non-admin users attempting to access the licensing module should be completely unaffected by this fix. This includes:
- Admin/doctor user logins and navigation
- Non-admin user access to their authorized modules
- All other sidebar functionality (collapse, profile, logout)
- All other routes and pages in the application

## Hypothesized Root Cause

Based on the bug description and code analysis, the most likely issues are:

1. **Missing moduleId on Licensing Item**: The licensing navigation item in `SidebarComponent.tsx` does not have a `moduleId` property, so it's not being filtered by the role-based visibility logic. The filtering logic checks `!item.moduleId || user.permissions?.includes(item.moduleId)`, which means items without a moduleId are always shown.

2. **No Route Protection**: The `/admin/software-delivery` page is a client-side component without any authentication or authorization checks. Non-admin users can access it directly via URL without any restrictions.

3. **Incomplete Filtering Logic**: The current filtering in SidebarComponent only checks if the user has the permission in their permissions array, but doesn't explicitly check for admin/doctor role for admin-only modules.

## Correctness Properties

Property 1: Bug Condition - Licensing Module Hidden from Non-Admin Users

_For any_ user where the bug condition holds (user.role is 'receptionist' or 'pharmacist'), the fixed sidebar component SHALL NOT display the licensing navigation item, and the fixed `/admin/software-delivery` route SHALL redirect or deny access to non-admin users.

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation - Admin Access and Other Modules Unchanged

_For any_ user where the bug condition does NOT hold (user.role is 'doctor' or 'admin'), the fixed code SHALL produce the same result as the original code, preserving all existing functionality for admin users and all other modules for all users.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File 1**: `src/components/layout/SidebarComponent.tsx`

**Function**: Navigation item filtering logic

**Specific Changes**:
1. **Add moduleId to Licensing Item**: Add `moduleId: 'licensing'` to the licensing navigation item object so it participates in the role-based filtering logic.

2. **Ensure Role-Based Filtering**: Verify that the filtering logic correctly handles the licensing module by checking that non-admin users don't have the 'licensing' permission in their permissions array.

**File 2**: `src/app/admin/software-delivery/page.tsx`

**Function**: Component initialization

**Specific Changes**:
1. **Add Route Protection**: Add a useEffect hook that checks the current user's role on component mount. If the user is not a doctor/admin, redirect them to the home page or a 403 access denied page.

2. **Add Loading State**: Show a loading state while checking permissions to prevent flash of content before redirect.

3. **Conditional Rendering**: Only render the dashboard content if the user is authenticated and has the admin/doctor role.

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Write tests that simulate non-admin user logins and verify that the licensing module is visible in the sidebar and accessible via direct URL. Run these tests on the UNFIXED code to observe failures and understand the root cause.

**Test Cases**:
1. **Receptionist Sidebar Visibility Test**: Simulate a receptionist login and check if the licensing item is present in the rendered sidebar (will fail on unfixed code - item will be visible)
2. **Pharmacist Sidebar Visibility Test**: Simulate a pharmacist login and check if the licensing item is present in the rendered sidebar (will fail on unfixed code - item will be visible)
3. **Receptionist Direct URL Access Test**: Simulate a receptionist navigating to `/admin/software-delivery` and verify the page loads without redirect (will fail on unfixed code - page will load)
4. **Pharmacist Direct URL Access Test**: Simulate a pharmacist navigating to `/admin/software-delivery` and verify the page loads without redirect (will fail on unfixed code - page will load)

**Expected Counterexamples**:
- Licensing navigation item is visible in sidebar for non-admin users
- `/admin/software-delivery` page loads without any access restrictions for non-admin users
- Possible causes: missing moduleId on licensing item, no route protection on software-delivery page

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL user WHERE isBugCondition(user) DO
  sidebarItems := renderSidebar(user)
  ASSERT licensingItemNotInSidebarItems(sidebarItems)
  
  pageAccess := attemptAccessSoftwareDeliveryPage(user)
  ASSERT pageAccess.redirected OR pageAccess.accessDenied
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL user WHERE NOT isBugCondition(user) DO
  ASSERT renderSidebar_original(user) = renderSidebar_fixed(user)
  ASSERT canAccessSoftwareDeliveryPage_original(user) = canAccessSoftwareDeliveryPage_fixed(user)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for admin users and other modules, then write property-based tests capturing that behavior.

**Test Cases**:
1. **Admin Sidebar Visibility Preservation**: Verify that doctor/admin users continue to see the licensing module in the sidebar after the fix
2. **Admin Direct URL Access Preservation**: Verify that doctor/admin users can still access `/admin/software-delivery` directly after the fix
3. **Other Modules Preservation**: Verify that all other modules continue to display correctly for all users after the fix
4. **Sidebar Functionality Preservation**: Verify that sidebar collapse/expand, profile display, and logout continue to work for all users

### Unit Tests

- Test that licensing item is filtered out for receptionist users
- Test that licensing item is filtered out for pharmacist users
- Test that licensing item is visible for doctor/admin users
- Test that `/admin/software-delivery` redirects non-admin users
- Test that `/admin/software-delivery` loads normally for admin users
- Test that other sidebar items are not affected by the fix

### Property-Based Tests

- Generate random user roles and verify licensing visibility matches expected behavior
- Generate random navigation scenarios and verify only authorized modules are visible
- Test that all non-licensing modules continue to display correctly across all user roles
- Test that sidebar functionality (collapse, profile, logout) works for all user roles

### Integration Tests

- Test full login flow for receptionist → verify licensing not visible → verify direct URL access blocked
- Test full login flow for pharmacist → verify licensing not visible → verify direct URL access blocked
- Test full login flow for doctor → verify licensing visible → verify direct URL access works
- Test switching between user roles and verify sidebar updates correctly
- Test that other modules continue to work correctly after the fix
