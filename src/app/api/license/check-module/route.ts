/**
 * POST /api/license/check-module
 * Check if a module is accessible for a license
 */

import { validateLicense, checkModuleAccess } from '@/lib/license-validator';
import { getCurrentUser } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licenseKey, module } = body;

    if (!licenseKey || !module) {
      return Response.json(
        { error: 'License key and module are required' },
        { status: 400 }
      );
    }

    // Get current user's customer ID if available
    const currentUser = getCurrentUser();
    const currentCustomerId = currentUser && 'customerId' in currentUser ? (currentUser as any).customerId : undefined;

    // First validate the license
    const licenseData = await validateLicense(licenseKey, currentCustomerId);
    if (!licenseData.valid || !licenseData.license) {
      return Response.json(
        {
          allowed: false,
          reason: licenseData.reason || 'Invalid license',
        },
        { status: 403 }
      );
    }

    // Check module access
    const allowed = checkModuleAccess(licenseData.license.id, module, currentCustomerId);

    return Response.json({
      allowed,
      reason: allowed ? undefined : 'Module not available in your plan',
    });
  } catch (error) {
    console.error('Module check error:', error);
    return Response.json(
      { error: 'Failed to check module access' },
      { status: 500 }
    );
  }
}
