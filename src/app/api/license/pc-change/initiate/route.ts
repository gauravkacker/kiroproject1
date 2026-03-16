/**
 * POST /api/license/pc-change/initiate
 * Initiates PC change workflow
 * Generates new Machine ID and returns guidance
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateNewMachineId, getPcChangeGuidance } from '@/lib/machine-binding/pc-change-workflow';

export async function POST(request: NextRequest) {
  try {
    // Generate new Machine ID
    const machineIdResult = generateNewMachineId();

    if (!machineIdResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: machineIdResult.error || 'Failed to generate new Machine ID',
        },
        { status: 500 }
      );
    }

    // Get guidance for user
    const guidance = getPcChangeGuidance();

    return NextResponse.json({
      success: true,
      newMachineId: machineIdResult.machineId,
      components: machineIdResult.components,
      timestamp: machineIdResult.timestamp,
      guidance,
    });
  } catch (error) {
    console.error('Error initiating PC change:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initiate PC change',
      },
      { status: 500 }
    );
  }
}
