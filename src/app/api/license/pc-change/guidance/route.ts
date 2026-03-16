/**
 * GET /api/license/pc-change/guidance
 * Returns guidance for user on PC change workflow
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getPcChangeGuidance,
  getAdminTransferGuidance,
} from '@/lib/machine-binding/pc-change-workflow';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'user'; // 'user' or 'admin'
    const oldMachineId = searchParams.get('oldMachineId');
    const newMachineId = searchParams.get('newMachineId');

    if (type === 'admin') {
      if (!oldMachineId || !newMachineId) {
        return NextResponse.json(
          {
            success: false,
            error: 'Missing required parameters: oldMachineId, newMachineId',
          },
          { status: 400 }
        );
      }

      const guidance = getAdminTransferGuidance(oldMachineId, newMachineId);
      return NextResponse.json({
        success: true,
        guidance,
      });
    }

    // Default: user guidance
    const guidance = getPcChangeGuidance();
    return NextResponse.json({
      success: true,
      guidance,
    });
  } catch (error) {
    console.error('Error getting PC change guidance:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get guidance',
      },
      { status: 500 }
    );
  }
}
