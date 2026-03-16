/**
 * GET /api/license/check-existing
 * Check if a license is already activated
 */

import { db } from '@/lib/db/database';
import { validateLicense } from '@/lib/license-validator';
import { getCurrentUser } from '@/lib/permissions';

export async function GET() {
  try {
    // Check if license key exists in settings
    const settings = db.getAll('settings') || [];
    const licenseSetting = settings.find((s: any) => s.key === 'license_key');

    if (!licenseSetting) {
      return Response.json({
        hasLicense: false,
        isValid: false,
      });
    }

    const licenseKey = (licenseSetting as any).value;

    // Get current user's customer ID
    const currentUser = getCurrentUser();
    const currentCustomerId = currentUser?.customerId;

    // Validate the license
    const validation = await validateLicense(licenseKey, currentCustomerId);

    return Response.json({
      hasLicense: true,
      isValid: validation.valid,
      licenseKey: validation.valid ? licenseKey : undefined,
      expiresAt: validation.expiresAt,
      daysRemaining: validation.daysRemaining,
      modules: validation.modules,
    });
  } catch (error) {
    console.error('Error checking existing license:', error);
    return Response.json(
      { hasLicense: false, isValid: false },
      { status: 500 }
    );
  }
}
