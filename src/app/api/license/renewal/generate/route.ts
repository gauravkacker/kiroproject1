/**
 * API Route: Generate Renewal .LIC File
 * Admin endpoint to generate renewal .LIC file
 */

import { NextRequest, NextResponse } from 'next/server';
import { completeRenewalWorkflow } from '@/lib/machine-binding/license-renewal';
import { validateAdminAuthorization } from '@/lib/machine-binding/admin-license-transfer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { machineId, licenseKey, renewalDays, adminId } = body;

    // Validate required fields
    if (!machineId || !licenseKey || !renewalDays || !adminId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required fields: machineId, licenseKey, renewalDays, adminId',
        },
        { status: 400 }
      );
    }

    // Validate admin authorization
    const isAdmin = await validateAdminAuthorization(adminId);
    if (!isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: 'Unauthorized: Admin access required',
        },
        { status: 403 }
      );
    }

    // Validate renewal days
    if (typeof renewalDays !== 'number' || renewalDays <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid renewal days: must be a positive number',
        },
        { status: 400 }
      );
    }

    // Generate renewal .LIC file
    const result = await completeRenewalWorkflow({
      machineId,
      licenseKey,
      renewalDays,
      adminId,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: result.message,
        },
        { status: 400 }
      );
    }

    // Convert .LIC file to base64 for transmission
    const licFileBase64 = result.renewalLicFile?.toString('base64');

    return NextResponse.json({
      success: true,
      message: result.message,
      licFile: licFileBase64,
      newExpiresAt: result.newExpiresAt,
      remainingDays: result.remainingDays,
      totalDays: result.totalDays,
    });
  } catch (error) {
    console.error('Error generating renewal .LIC file:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
