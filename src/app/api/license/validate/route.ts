/**
 * POST /api/license/validate
 * Validate a license key
 */

import { validateLicense } from '@/lib/license-validator';
import { getCurrentUser } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licenseKey } = body;

    if (!licenseKey) {
      return Response.json(
        { error: 'License key is required' },
        { status: 400 }
      );
    }

    // Get current user's customer ID if available
    const currentUser = getCurrentUser();
    const currentCustomerId = currentUser && 'customerId' in currentUser ? (currentUser as any).customerId : undefined;

    const result = await validateLicense(licenseKey, currentCustomerId);

    return Response.json(result);
  } catch (error) {
    console.error('License validation error:', error);
    return Response.json(
      { error: 'Failed to validate license' },
      { status: 500 }
    );
  }
}
