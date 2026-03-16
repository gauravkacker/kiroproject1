# Licensing Module Deployment Guide

## Overview

The licensing module is an internal-only feature that should not be included in customer builds. This guide explains how to control the licensing module visibility based on your deployment environment.

## Two-Layer Control System

The licensing module has two layers of control:

### 1. Build-Time Configuration (Environment Variable)
For automated builds and deployments, use the `NEXT_PUBLIC_ENABLE_LICENSING` environment variable.

### 2. Package Generation UI (Recommended for Manual Deployments)
When generating customer packages through the licensing module UI, you can now toggle the licensing module inclusion directly.

## Configuration

### For Internal/Development Builds (Your Use)

Set the environment variable to `true`:

```bash
NEXT_PUBLIC_ENABLE_LICENSING=true
```

This enables:
- Licensing module appears in the sidebar for doctor (admin) users
- Access to `/admin/software-delivery` and all licensing management features
- All licensing-related routes and functionality

### For Customer Builds (Delivered Software)

#### Option 1: Using Package Generation UI (Recommended)

1. Go to **Licensing → Generate Packages**
2. Select the customer
3. Choose package type (PM2, EXE, or Portable)
4. **Leave "Include Licensing Module" unchecked** (default)
5. Click "Generate Package"

The generated package will have `NEXT_PUBLIC_ENABLE_LICENSING=false` automatically set.

#### Option 2: Manual Build Configuration

Set the environment variable to `false`:

```bash
NEXT_PUBLIC_ENABLE_LICENSING=false
# OR simply omit the variable
```

## Package Generation UI

When generating a deployment package for a customer:

```
┌─────────────────────────────────────────┐
│ Generate Deployment Package             │
├─────────────────────────────────────────┤
│ Select Customer: [Dropdown]             │
│                                         │
│ Package Type:                           │
│ ○ PM2 Bundle (~200MB)                   │
│ ○ Windows EXE (~300MB)                  │
│ ○ Portable Executable (~250MB)          │
│                                         │
│ ☐ Include Licensing Module              │
│   (Internal use only - disable for      │
│    customer builds)                     │
│                                         │
│ [Generate Package]                      │
└─────────────────────────────────────────┘
```

**Default Behavior:**
- Checkbox is **unchecked** by default
- Licensing module is **disabled** in generated packages
- Customers cannot see or access licensing features

**For Internal Testing:**
- Check the box to include licensing module in the package
- Useful for testing the full system before customer delivery

## Build Process

### Internal Build (For Your Use)

```bash
# Development
npm run dev
# .env.local has NEXT_PUBLIC_ENABLE_LICENSING=true

# Production
npm run build
npm start
# Ensure .env.local or .env.production has NEXT_PUBLIC_ENABLE_LICENSING=true
```

### Customer Build (For Distribution)

#### Using Package Generation UI:
1. Navigate to Licensing → Generate Packages
2. Select customer
3. Leave "Include Licensing Module" unchecked
4. Generate and download package

#### Using Manual Build:
```bash
# Create a customer-specific .env file
echo "NEXT_PUBLIC_ENABLE_LICENSING=false" > .env.production.local

# Build for customer
npm run build
npm start
```

## Environment Files

- `.env.example` - Template showing all available environment variables
- `.env.local` - Local development configuration (internal use, licensing enabled)
- `.env.production` - Production configuration (if needed)
- `.env.production.local` - Production override (use for customer builds)

## Security Notes

1. **NEXT_PUBLIC_ prefix**: This variable is exposed to the browser. It's safe because it only controls UI visibility, not actual security.

2. **Route Protection**: Even if a customer somehow enables the variable, the `/admin/software-delivery` page has server-side authorization checks that verify the user is a doctor (admin).

3. **Complete Isolation**: The licensing module is completely isolated from customer functionality. Disabling it has no impact on:
   - Patient management
   - Appointments
   - Queue management
   - Billing
   - Prescriptions
   - Any other clinic features

## Verification

To verify the licensing module is properly disabled in a customer build:

1. Check that "Licensing" does not appear in the sidebar
2. Attempt to navigate directly to `/admin/software-delivery` - should redirect to home page
3. Check browser console - no errors related to licensing module
4. Verify all other modules work normally

## Deployment Checklist

### For Internal Builds:
- [ ] `NEXT_PUBLIC_ENABLE_LICENSING=true` in .env.local
- [ ] Licensing module visible in sidebar
- [ ] Can access `/admin/software-delivery`
- [ ] Can generate packages with licensing module included

### For Customer Builds (Using UI):
- [ ] Navigate to Licensing → Generate Packages
- [ ] Select customer
- [ ] Leave "Include Licensing Module" unchecked
- [ ] Generate package
- [ ] Verify licensing module not visible in generated package
- [ ] Test all other modules work normally

### For Customer Builds (Manual):
- [ ] `NEXT_PUBLIC_ENABLE_LICENSING=false` in build config
- [ ] Licensing module not visible in sidebar
- [ ] Direct URL access to `/admin/software-delivery` redirects to home
- [ ] Verify no console errors
- [ ] Confirm other modules work normally
