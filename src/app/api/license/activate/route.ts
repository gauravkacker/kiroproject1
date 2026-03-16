/**
 * POST /api/license/activate
 * Activate a license key and register computer session
 */

import { validateLicense } from '@/lib/license-validator';
import { registerComputerSession } from '@/lib/license-session-manager';
import { serverDb as db } from '@/lib/db/server-database';
import { getCurrentUser } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licenseKey } = body;

    if (!licenseKey) {
      return Response.json(
        { success: false, error: 'License key is required' },
        { status: 400 }
      );
    }

    // Get current user's customer ID if available
    const currentUser = getCurrentUser();
    const currentCustomerId = currentUser && 'customerId' in currentUser ? (currentUser as any).customerId : undefined;

    // Validate license
    const validation = await validateLicense(licenseKey, currentCustomerId);

    if (!validation.valid) {
      return Response.json(
        {
          success: false,
          reason: validation.reason || 'License validation failed',
        },
        { status: 400 }
      );
    }

    // Register computer session
    const sessionResult = registerComputerSession(validation.license!.id);

    if (!sessionResult.success) {
      return Response.json(
        {
          success: false,
          reason: sessionResult.reason || 'Failed to register computer session',
        },
        { status: 400 }
      );
    }

    // Store license key in database settings
    const settings = db.getAll('settings') || [];
    const licenseSetting = settings.find((s: any) => s.key === 'license_key');

    if (licenseSetting) {
      db.update('settings', (licenseSetting as any).id, {
        value: licenseKey,
        updatedAt: new Date(),
      });
    } else {
      db.create('settings', {
        key: 'license_key',
        value: licenseKey,
        category: 'license',
      });
    }

    // Log activation
    db.create('license_audit_log', {
      licenseId: validation.license!.id,
      customerId: validation.license!.customerId,
      action: 'License activated',
      details: `Computer: ${sessionResult.session?.computerName} (${sessionResult.session?.computerIp})`,
      performedBy: 'system',
    });

    return Response.json({
      success: true,
      license: validation.license,
      session: sessionResult.session,
      modules: validation.modules,
    });
  } catch (error) {
    console.error('License activation error:', error);
    return Response.json(
      { success: false, error: 'Failed to activate license' },
      { status: 500 }
    );
  }
}
