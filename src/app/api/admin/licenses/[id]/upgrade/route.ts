/**
 * API Route for License Upgrade
 * Upgrades single-PC licenses to multi-PC
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerDatabase } from '@/lib/db/server-database';
import { createMultiPCLicenseManager } from '@/lib/machine-binding/multi-pc-license-manager';
import { regenerateLicFile } from '@/lib/machine-binding/lic-file-manager';
import type { AuthorizedMachine } from '@/lib/db/schema';

/**
 * POST /api/admin/licenses/[id]/upgrade
 * Upgrade a single-PC license to multi-PC
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { newMaxMachines, adminUserId } = body;

    if (!newMaxMachines || !adminUserId) {
      return NextResponse.json(
        { error: 'newMaxMachines and adminUserId are required' },
        { status: 400 }
      );
    }

    if (typeof newMaxMachines !== 'number' || newMaxMachines < 2 || newMaxMachines > 100) {
      return NextResponse.json(
        { error: 'newMaxMachines must be between 2 and 100' },
        { status: 400 }
      );
    }

    const db = getServerDatabase();
    const manager = createMultiPCLicenseManager(db);

    // Store original state for rollback
    const originalLicense = await db.licenses.findOne({ id: params.id });
    if (!originalLicense) {
      return NextResponse.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    // Upgrade license
    const result = await manager.upgradeLicense({
      licenseId: params.id,
      newMaxMachines,
      adminUserId,
    });

    if (!result.success) {
      const statusCode = result.errorCode === 'LICENSE_NOT_FOUND' ? 404 : 400;
      return NextResponse.json(
        { error: result.error, errorCode: result.errorCode },
        { status: statusCode }
      );
    }

    // Get updated license details
    const license = await db.licenses.findOne({ id: params.id });
    if (!license) {
      return NextResponse.json(
        { error: 'License not found after upgrade' },
        { status: 500 }
      );
    }

    // Parse authorized machines
    const authorizedMachines: AuthorizedMachine[] = license.authorizedMachines
      ? JSON.parse(license.authorizedMachines)
      : [];

    // Generate new .LIC file v2.0 using regenerateLicFile
    const licenseKey = Buffer.from(license.licenseKey, 'utf-8');
    const regenerationResult = regenerateLicFile(
      {
        licenseKey: license.licenseKey,
        customerId: license.customerId,
        licenseType: 'multi-pc',
        maxMachines: newMaxMachines,
        authorizedMachines,
        expiresAt: license.expiresAt || new Date(),
        modules: license.modules,
        maxPrescriptions: license.maxPrescriptions,
        createdAt: license.createdAt,
      },
      licenseKey
    );

    // If regeneration fails, rollback the database changes
    if (!regenerationResult.success) {
      console.error('LIC file regeneration failed, rolling back:', regenerationResult.error);
      
      // Rollback: restore original license state
      await db.licenses.update(
        { id: params.id },
        {
          licenseType: originalLicense.licenseType,
          maxMachines: originalLicense.maxMachines,
          machineHistory: originalLicense.machineHistory,
          updatedAt: new Date(),
        }
      );

      return NextResponse.json(
        { 
          error: 'Failed to regenerate license file. Changes have been rolled back.',
          details: regenerationResult.error 
        },
        { status: 500 }
      );
    }

    // Convert to base64 for transmission
    const licFileBase64 = regenerationResult.licFile!.toString('base64');

    // Log audit
    const { AuditLogger } = await import('@/lib/audit-logger');
    const auditLogger = new AuditLogger();
    auditLogger.logLicenseUpgrade(
      adminUserId,
      params.id,
      1, // oldMaxMachines (single-PC)
      newMaxMachines,
      {
        preservedMachineId: authorizedMachines[0]?.machineId,
      }
    );

    return NextResponse.json({
      success: true,
      oldType: result.oldType,
      newType: result.newType,
      newMaxMachines: result.newMaxMachines,
      licFileBase64,
      message: 'License upgraded successfully',
    });
  } catch (error) {
    console.error('Failed to upgrade license:', error);
    return NextResponse.json(
      { error: 'Failed to upgrade license' },
      { status: 500 }
    );
  }
}
