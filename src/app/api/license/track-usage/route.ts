/**
 * POST /api/license/track-usage
 * Track usage for a license
 */

import { validateLicense, trackUsage } from '@/lib/license-validator';
import { getCurrentUser } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licenseKey, action } = body;

    if (!licenseKey || !action) {
      return Response.json(
        { error: 'License key and action are required' },
        { status: 400 }
      );
    }

    // Get current user's customer ID
    const currentUser = getCurrentUser();
    const currentCustomerId = currentUser?.customerId;

    // Validate the license first
    const licenseData = await validateLicense(licenseKey, currentCustomerId);
    if (!licenseData.valid || !licenseData.license) {
      return Response.json(
        { error: 'Invalid license' },
        { status: 403 }
      );
    }

    // Track the usage
    trackUsage(licenseData.license.id, action);

    return Response.json({
      success: true,
      message: 'Usage tracked successfully',
    });
  } catch (error) {
    console.error('Usage tracking error:', error);
    return Response.json(
      { error: 'Failed to track usage' },
      { status: 500 }
    );
  }
}
