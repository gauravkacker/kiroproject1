/**
 * GET /api/license/backups
 * Lists all available backups
 * Implements BR10: Backup & Restore requirement
 */

import { NextRequest, NextResponse } from 'next/server';
import { listBackups } from '@/lib/machine-binding/backup-restore';

export async function GET(request: NextRequest) {
  try {
    const result = listBackups();

    if (result.success) {
      return NextResponse.json({
        success: true,
        backups: result.backups || [],
      });
    } else {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to list backups' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error listing backups:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list backups',
      },
      { status: 500 }
    );
  }
}
