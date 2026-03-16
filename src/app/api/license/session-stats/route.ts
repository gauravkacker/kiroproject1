/**
 * GET /api/license/session-stats
 * Get license session statistics
 */

import { getLicenseSessionStats } from '@/lib/license-session-manager';
import { serverDb as db } from '@/lib/db/server-database';

export async function GET() {
  try {
    // Get license key from settings
    const settings = db.getAll('settings') || [];
    const licenseSetting = settings.find((s: any) => s.key === 'license_key');

    if (!licenseSetting) {
      return Response.json(
        { error: 'No license found' },
        { status: 404 }
      );
    }

    const licenseKey = (licenseSetting as any).value;

    // Get license
    const licenses = db.getAll('licenses') || [];
    const license = licenses.find((l: any) => l.licenseKey === licenseKey);

    if (!license) {
      return Response.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    // Get session stats
    const stats = getLicenseSessionStats((license as any).id);

    return Response.json(stats);
  } catch (error) {
    console.error('Error getting session stats:', error);
    return Response.json(
      { error: 'Failed to get session stats' },
      { status: 500 }
    );
  }
}
