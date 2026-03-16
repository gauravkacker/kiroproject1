/**
 * POST /api/license/restore
 * Restores license from backup
 * Implements BR6, BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { restoreBackup } from '@/lib/machine-binding/backup-restore';
import { storeLicense } from '@/lib/machine-binding/local-license-storage';
import { generateEncryptionKey } from '@/lib/machine-binding/encryption';

export async function POST(request: NextRequest) {
  try {
    const { backupId } = await request.json();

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

    // Restore from backup
    const restoreResult = restoreBackup(backupId, encryptionKey);

    if (!restoreResult.success) {
      return NextResponse.json(
        { success: false, error: restoreResult.error || 'Failed to restore backup' },
        { status: 500 }
      );
    }

    // Store restored license
    if (restoreResult.licenseData && restoreResult.licFileBuffer) {
      const storeResult = storeLicense(
        restoreResult.licenseData,
        restoreResult.licFileBuffer,
        encryptionKey
      );

      if (!storeResult.success) {
        return NextResponse.json(
          { success: false, error: storeResult.error || 'Failed to store restored license' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: 'License restored successfully',
      licenseData: restoreResult.licenseData,
    });
  } catch (error) {
    console.error('Error restoring backup:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to restore backup',
      },
      { status: 500 }
    );
  }
}
