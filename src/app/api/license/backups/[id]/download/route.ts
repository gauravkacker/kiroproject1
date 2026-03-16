/**
 * GET /api/license/backups/[id]/download
 * Downloads a backup file
 * Implements BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { exportBackupFile, getBackupInfo } from '@/lib/machine-binding/backup-restore';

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

    // Get backup info to verify it exists
    const backupInfo = getBackupInfo(backupId);
    if (!backupInfo) {
      return NextResponse.json(
        { success: false, error: 'Backup not found' },
        { status: 404 }
      );
    }

    // Export backup file
    const result = exportBackupFile(backupId);

    if (result.success && result.data) {
      return new NextResponse(result.data as BodyInit, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${backupId}.bin"`,
          'Content-Length': result.data.length.toString(),
        },
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to export backup' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error downloading backup:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to download backup',
      },
      { status: 500 }
    );
  }
}
