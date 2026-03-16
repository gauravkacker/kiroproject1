/**
 * GET /api/admin/licenses - Get all licenses
 * POST /api/admin/licenses/generate - Generate new license
 */

import { serverDb } from '@/lib/db/server-database';
import { generateKey } from '@/lib/license-key-generator';
import { generateLicFile } from '@/lib/machine-binding/lic-file-manager';
import { getMachineIdHash } from '@/lib/machine-binding/machine-id-generator';
import type { License, Customer, PurchasePlan } from '@/lib/db/schema';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const customerId = searchParams.get('customerId');
    const status = searchParams.get('status');

    let licenses = serverDb.getAll<License>('licenses');

    // Filter by customer
    if (customerId) {
      licenses = licenses.filter((l) => l.customerId === customerId);
    }

    // Filter by status
    if (status) {
      licenses = licenses.filter((l) => l.status === status);
    }

    // Paginate
    const total = licenses.length;
    const start = (page - 1) * limit;
    const paginatedLicenses = licenses.slice(start, start + limit);

    return Response.json({
      licenses: paginatedLicenses,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get licenses error:', error);
    return Response.json(
      { error: 'Failed to get licenses' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      customerId, 
      planId, 
      startDate, 
      maxConcurrentComputers, 
      machineId,
      // Multi-PC fields
      licenseType = 'single-pc',
      maxMachines = 1,
      initialMachineIds = [],
    } = body;

    if (!customerId || !planId) {
      return Response.json(
        { error: 'Customer ID and Plan ID are required' },
        { status: 400 }
      );
    }

    // Validate license type and machine IDs
    if (licenseType === 'single-pc') {
      if (!machineId && initialMachineIds.length === 0) {
        return Response.json(
          { error: 'Machine ID is required for single-PC license generation' },
          { status: 400 }
        );
      }
    } else if (licenseType === 'multi-pc') {
      if (initialMachineIds.length === 0) {
        return Response.json(
          { error: 'At least one Machine ID is required for multi-PC license generation' },
          { status: 400 }
        );
      }
      if (maxMachines < 2 || maxMachines > 100) {
        return Response.json(
          { error: 'maxMachines must be between 2 and 100 for multi-PC licenses' },
          { status: 400 }
        );
      }
      if (initialMachineIds.length > maxMachines) {
        return Response.json(
          { error: `Initial Machine IDs count (${initialMachineIds.length}) exceeds maxMachines (${maxMachines})` },
          { status: 400 }
        );
      }
    }

    // Verify customer exists
    const customer = serverDb.getById<Customer>('customers', customerId);
    if (!customer) {
      return Response.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Get plan details
    const plan = serverDb.getById<PurchasePlan>('purchase_plans', planId);
    if (!plan) {
      return Response.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    // Calculate dates
    const activatedAt = startDate ? new Date(startDate) : new Date();
    const expiresAt = new Date(activatedAt.getTime() + plan.validityDays * 24 * 60 * 60 * 1000);

    // Generate license key
    const licenseKey = generateKey(customerId, planId, 'time');

    // Prepare authorized machines array
    const machineIds = licenseType === 'single-pc' 
      ? [machineId || initialMachineIds[0]]
      : initialMachineIds;

    const authorizedMachines = machineIds.map((mid: string) => ({
      machineId: mid,
      machineIdHash: getMachineIdHash(mid),
      addedAt: activatedAt.toISOString(),
      addedBy: 'admin',
    }));

    // Generate .LIC file (v2.0 for multi-PC, v1.0 for single-PC)
    const encryptionKey = Buffer.from(process.env.LIC_ENCRYPTION_KEY || 'default-key-32-bytes-long-here', 'utf-8').subarray(0, 32);
    
    let licFileResult;
    if (licenseType === 'multi-pc') {
      // Use v2.0 format
      const { createLicFileV2 } = await import('@/lib/machine-binding/lic-file');
      const licFileBuffer = createLicFileV2(
        {
          licenseKey,
          customerId,
          licenseType: 'multi-pc',
          maxMachines,
          authorizedMachines,
          expiresAt,
          modules: plan.modules,
          maxPrescriptions: plan.maxPrescriptions,
          createdAt: activatedAt,
          formatVersion: '2.0',
        },
        encryptionKey
      );
      licFileResult = { success: true, licFile: licFileBuffer };
    } else {
      // Use v1.0 format for backward compatibility
      licFileResult = generateLicFile(
        {
          licenseKey,
          customerId,
          machineId: machineIds[0],
          machineIdHash: authorizedMachines[0].machineIdHash,
          expiresAt,
          modules: plan.modules,
          maxPrescriptions: plan.maxPrescriptions,
        },
        encryptionKey
      );
    }

    if (!licFileResult.success || !licFileResult.licFile) {
      return Response.json(
        { error: licFileResult.error || 'Failed to generate .LIC file' },
        { status: 500 }
      );
    }

    // Convert .LIC file to base64 for storage and transmission
    const licFileBase64 = licFileResult.licFile.toString('base64');
    const licFileHash = getMachineIdHash(licFileBase64);

    // Initialize machine history
    const machineHistory = machineIds.map((mid: string) => ({
      eventType: 'added',
      machineId: mid,
      timestamp: activatedAt.toISOString(),
      performedBy: 'admin',
      details: 'Initial license generation',
    }));

    // Create license
    const license = serverDb.create('licenses', {
      customerId,
      licenseKey,
      validityType: 'time',
      validityDays: plan.validityDays,
      maxPrescriptions: plan.maxPrescriptions,
      maxConcurrentComputers: maxConcurrentComputers || 5,
      modules: plan.modules,
      activatedAt,
      expiresAt,
      status: 'active',
      // Legacy fields (for single-PC backward compatibility)
      machineId: machineIds[0],
      machineIdHash: authorizedMachines[0].machineIdHash,
      // Multi-PC fields
      licenseType,
      maxMachines,
      authorizedMachines: JSON.stringify(authorizedMachines),
      machineHistory: JSON.stringify(machineHistory),
      licFileHash,
      backupLicFile: licFileBase64,
    }) as License;

    // Create license usage record
    serverDb.create('license_usage', {
      licenseId: license.id,
      prescriptionsUsed: 0,
      daysUsed: 0,
    });

    // Log audit
    serverDb.create('license_audit_log', {
      licenseId: license.id,
      customerId,
      action: `License generated (${licenseType}, ${machineIds.length} machine(s))`,
      performedBy: 'admin',
      details: JSON.stringify({
        licenseType,
        maxMachines,
        initialMachineCount: machineIds.length,
      }),
    });

    // Log to audit logger
    const { AuditLogger } = await import('@/lib/audit-logger');
    const auditLogger = new AuditLogger();
    auditLogger.logLicenseCreation(
      'admin',
      license.id,
      licenseType,
      machineIds,
      maxMachines,
      {
        customerId,
        planId,
        modules: plan.modules,
      }
    );

    return Response.json(
      {
        license: {
          id: license.id,
          licenseKey,
          licenseType,
          maxMachines,
          authorizedMachineCount: machineIds.length,
          activatedAt,
          expiresAt,
          maxConcurrentComputers: license.maxConcurrentComputers,
          modules: license.modules,
          machineId: machineIds[0], // For backward compatibility
          licFileBase64,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Generate license error:', error);
    return Response.json(
      { error: 'Failed to generate license' },
      { status: 500 }
    );
  }
}
