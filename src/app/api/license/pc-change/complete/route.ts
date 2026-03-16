/**
 * POST /api/license/pc-change/complete
 * Completes PC change workflow with new .LIC file
 */

import { NextRequest, NextResponse } from 'next/server';
import { completePcChangeWorkflow } from '@/lib/machine-binding/pc-change-workflow';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const oldMachineId = formData.get('oldMachineId') as string;
    const newMachineId = formData.get('newMachineId') as string;
    const licFile = formData.get('licFile') as File;

    // Validate inputs
    if (!oldMachineId || !newMachineId || !licFile) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: oldMachineId, newMachineId, licFile',
        },
        { status: 400 }
      );
    }

    // Read .LIC file
    const licFileBuffer = Buffer.from(await licFile.arrayBuffer());

    // Get encryption key from environment
    const encryptionKeyHex = process.env.LICENSE_ENCRYPTION_KEY;
    if (!encryptionKeyHex) {
      return NextResponse.json(
        {
          success: false,
          error: 'Encryption key not configured',
        },
        { status: 500 }
      );
    }

    const encryptionKey = Buffer.from(encryptionKeyHex, 'hex');

    // Complete PC change workflow
    const result = completePcChangeWorkflow(
      oldMachineId,
      newMachineId,
      licFileBuffer,
      encryptionKey
    );

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || result.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      oldMachineId: result.oldMachineId,
      newMachineId: result.newMachineId,
    });
  } catch (error) {
    console.error('Error completing PC change:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete PC change',
      },
      { status: 500 }
    );
  }
}
