/**
 * Machine ID Generation API
 * Generates a unique Machine ID for the current system
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateMachineId } from '@/lib/machine-binding/machine-id-generator';

export async function GET(request: NextRequest) {
  try {
    // Generate Machine ID
    const result = generateMachineId();

    return NextResponse.json(
      {
        success: true,
        machineId: result.machineId,
        timestamp: result.timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error generating Machine ID:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate Machine ID',
      },
      { status: 500 }
    );
  }
}
