/**
 * DELETE /api/license/backups/[id]
 * Deletes a backup
 * Implements BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { deleteBackup, getBackupInfo } from '@/lib/machine-binding/backup-restore';

export async function DELETE(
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

    // Verify backup exists
    const backupInfo = getBackupInfo(backupId);
    if (!backupInfo) {
      return NextResponse.json(
        { success: false, error: 'Backup not found' },
        { status: 404 }
      );
    }

    // Delete backup
    const result = deleteBackup(backupId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Backup deleted successfully',
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to delete backup' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error deleting backup:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete backup',
      },
      { status: 500 }
    );
  }
}
