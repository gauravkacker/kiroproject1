# Licensing Module Visibility Bugfix

## Introduction

The licensing module is currently visible to all user types in the sidebar navigation, but it should only be accessible to doctor (admin) users. This is an internal-only module that manages software licensing and should not be exposed to non-admin users like receptionists and pharmacists, even when they have valid licenses.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a non-admin user (receptionist, pharmacist) logs in THEN the licensing module appears in the sidebar navigation alongside other modules
1.2 WHEN a non-admin user clicks the licensing link THEN they can access the licensing module at `/admin/software-delivery`
1.3 WHEN a non-admin user navigates directly to `/admin/software-delivery` THEN the page loads without access restrictions

### Expected Behavior (Correct)

2.1 WHEN a non-admin user (receptionist, pharmacist) logs in THEN the licensing module does NOT appear in the sidebar navigation
2.2 WHEN a non-admin user attempts to access the licensing module via direct URL THEN they are redirected or shown an access denied message
2.3 WHEN a doctor (admin) user logs in THEN the licensing module appears in the sidebar navigation
2.4 WHEN a doctor (admin) user clicks the licensing link THEN they can access the licensing module at `/admin/software-delivery`

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a doctor (admin) user logs in THEN all other modules continue to display normally in the sidebar
3.2 WHEN a non-admin user logs in THEN all non-admin modules continue to display normally in the sidebar
3.3 WHEN a non-admin user accesses other modules they have permission for THEN those modules continue to function correctly
3.4 WHEN a user logs out THEN the sidebar is properly cleared and login page is displayed
