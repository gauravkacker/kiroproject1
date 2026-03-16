/**
 * API Routes for Machine ID Management
 * Handles adding, removing, and listing authorized Machine IDs
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerDatabase } from '@/lib/db/server-database';
import { createMultiPCLicenseManager } from '@/lib/machine-binding/multi-pc-license-manager';
import { regenerateLicFile } from '@/lib/machine-binding/lic-file-manager';
import type { AuthorizedMachine } from '@/lib/db/schema';

/**
 * GET /api/admin/licenses/[id]/machines
 * List all authorized Machine IDs for a license
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getServerDatabase();
    const manager = createMultiPCLicenseManager(db);

    const details = await manager.getLicenseDetails(params.id);

    if (!details) {
      return NextResponse.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      licenseId: details.licenseId,
      licenseType: details.licenseType,
      maxMachines: details.maxMachines,
      authorizedMachines: details.authorizedMachines,
      remainingSlots: details.remainingSlots,
    });
  } catch (error) {
    console.error('Failed to list authorized machines:', error);
    return NextResponse.json(
      { error: 'Failed to list authorized machines' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/licenses/[id]/machines
 * Add a Machine ID to the authorized list
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { machineId, adminUserId } = body;

    if (!machineId || !adminUserId) {
      return NextResponse.json(
        { error: 'machineId and adminUserId are required' },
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

    // Add Machine ID
    const result = await manager.addMachineId({
      licenseId: params.id,
      machineId,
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
        { error: 'License not found after update' },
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
        licenseType: (license.licenseType || 'single-pc') as 'single-pc' | 'multi-pc',
        maxMachines: license.maxMachines || 1,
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
          authorizedMachines: originalLicense.authorizedMachines,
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
    auditLogger.logMachineIdAdded(adminUserId, params.id, machineId, {
      remainingSlots: result.remainingSlots,
      totalAuthorized: result.authorizedCount,
    });

    return NextResponse.json({
      success: true,
      machineId: result.machineId,
      licFileBase64,
      message: 'Machine ID added successfully',
    });
  } catch (error) {
    console.error('Failed to add Machine ID:', error);
    return NextResponse.json(
      { error: 'Failed to add Machine ID' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/licenses/[id]/machines
 * Remove a Machine ID from the authorized list
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const machineId = searchParams.get('machineId');
    const adminUserId = searchParams.get('adminUserId');

    if (!machineId || !adminUserId) {
      return NextResponse.json(
        { error: 'machineId and adminUserId are required' },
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

    // Remove Machine ID
    const result = await manager.removeMachineId({
      licenseId: params.id,
      machineId,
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
        { error: 'License not found after update' },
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
        licenseType: (license.licenseType || 'single-pc') as 'single-pc' | 'multi-pc',
        maxMachines: license.maxMachines || 1,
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
          authorizedMachines: originalLicense.authorizedMachines,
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
    auditLogger.logMachineIdRemoved(adminUserId, params.id, machineId, {
      remainingSlots: result.remainingSlots,
      totalAuthorized: result.authorizedCount,
    });

    return NextResponse.json({
      success: true,
      machineId: result.machineId,
      licFileBase64,
      message: 'Machine ID removed successfully',
    });
  } catch (error) {
    console.error('Failed to remove Machine ID:', error);
    return NextResponse.json(
      { error: 'Failed to remove Machine ID' },
      { status: 500 }
    );
  }
}
