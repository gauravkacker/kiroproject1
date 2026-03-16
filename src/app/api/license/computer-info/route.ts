/**
 * GET /api/license/computer-info
 * Get current computer information
 */

import { getComputerInfo } from '@/lib/server-utils';

export async function GET() {
  try {
    const info = getComputerInfo();
    return Response.json(info);
  } catch (error) {
    console.error('Error getting computer info:', error);
    return Response.json(
      { name: 'Unknown', ip: '127.0.0.1' },
      { status: 500 }
    );
  }
}
