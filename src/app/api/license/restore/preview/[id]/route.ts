/**
 * GET /api/license/restore/preview/[id]
 * Preview what will be restored from a backup
 * Implements BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRestoreInfo } from '@/lib/machine-binding/backup-restore';
import { generateEncryptionKey } from '@/lib/machine-binding/encryption';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const backupId = params.id;

    if (!backupId) {
      return NextResponse.json(
        { success: false, error: 'Backup ID is required' },
        { status: 400 }
      );
    }

    // Get encryption key from environment or generate one
    const encryptionKeyStr = process.env.LICENSE_ENCRYPTION_KEY;
    let encryptionKey: Buffer;

    if (encryptionKeyStr) {
      encryptionKey = Buffer.from(encryptionKeyStr, 'hex');
    } else {
      encryptionKey = generateEncryptionKey();
    }

    // Get restore info
    const result = getRestoreInfo(backupId, encryptionKey);

    if (result.success) {
      return NextResponse.json({
        success: true,
        info: result.info,
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to get restore info' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error getting restore info:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get restore info',
      },
      { status: 500 }
    );
  }
}
