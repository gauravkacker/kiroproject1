/**
 * POST /api/license/heartbeat
 * Update session heartbeat to keep computer registered
 */

import { updateSessionHeartbeat, getLicenseSessionStats } from '@/lib/license-session-manager';
import { serverDb as db } from '@/lib/db/server-database';

export async function POST() {
  try {
    // Get license key from settings
    const settings = db.getAll('settings') || [];
    const licenseSetting = settings.find((s: any) => s.key === 'license_key');

    if (!licenseSetting) {
      return Response.json(
        { success: false, error: 'No license found' },
        { status: 404 }
      );
    }

    const licenseKey = (licenseSetting as any).value;

    // Get license
    const licenses = db.getAll('licenses') || [];
    const license = licenses.find((l: any) => l.licenseKey === licenseKey);

    if (!license) {
      return Response.json(
        { success: false, error: 'License not found' },
        { status: 404 }
      );
    }

    // Update heartbeat
    const updated = updateSessionHeartbeat((license as any).id);

    if (!updated) {
      return Response.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // Get session stats
    const stats = getLicenseSessionStats((license as any).id);

    return Response.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Heartbeat error:', error);
    return Response.json(
      { success: false, error: 'Failed to update heartbeat' },
      { status: 500 }
    );
  }
}
