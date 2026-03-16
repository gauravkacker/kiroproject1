/**
 * POST /api/license/backup
 * Creates a backup of the license file
 * Implements BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { backupLicense } from '@/lib/machine-binding/backup-restore';
import { generateEncryptionKey } from '@/lib/machine-binding/encryption';

export async function POST(request: NextRequest) {
  try {
    const { machineId } = await request.json();

    if (!machineId) {
      return NextResponse.json(
        { success: false, error: 'Machine ID is required' },
        { status: 400 }
      );
    }

    // Get encryption key from environment or generate one
    // In production, this should be stored securely
    const encryptionKeyStr = process.env.LICENSE_ENCRYPTION_KEY;
    let encryptionKey: Buffer;

    if (encryptionKeyStr) {
      encryptionKey = Buffer.from(encryptionKeyStr, 'hex');
    } else {
      // Generate a new key if not provided
      encryptionKey = generateEncryptionKey();
    }

    // Create backup
    const result = backupLicense(machineId, encryptionKey);

    if (result.success) {
      return NextResponse.json({
        success: true,
        backupId: result.backupId,
        message: 'Backup created successfully',
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to create backup' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error creating backup:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create backup',
      },
      { status: 500 }
    );
  }
}
