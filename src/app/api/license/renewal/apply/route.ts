/**
 * API Route: Apply Renewal .LIC File
 * User endpoint to apply renewal .LIC file
 */

import { NextRequest, NextResponse } from 'next/server';
import { processRenewal } from '@/lib/machine-binding/license-renewal';
import { storeLicense } from '@/lib/machine-binding/local-license-storage';
import { validateLicFileForMachine, extractLicenseData } from '@/lib/machine-binding/lic-file-manager';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { machineId, licFileBase64 } = body;

    // Validate required fields
    if (!machineId || !licFileBase64) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required fields: machineId, licFileBase64',
        },
        { status: 400 }
      );
    }

    // Convert base64 to buffer
    const licFileBuffer = Buffer.from(licFileBase64, 'base64');

    // Get encryption key
    const encryptionKey = Buffer.from(process.env.LICENSE_ENCRYPTION_KEY || '', 'hex');

    if (encryptionKey.length !== 32) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid encryption key configuration',
        },
        { status: 500 }
      );
    }

    // Validate .LIC file for this machine
    const validationResult = validateLicFileForMachine(
      licFileBuffer,
      machineId,
      encryptionKey
    );

    if (!validationResult.valid) {
      return NextResponse.json(
        {
          success: false,
          message: validationResult.error || 'Invalid .LIC file',
        },
        { status: 400 }
      );
    }

    // Extract license data
    const extractResult = extractLicenseData(licFileBuffer, encryptionKey);

    if (!extractResult.data) {
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to extract license data',
        },
        { status: 400 }
      );
    }

    // Store the new license locally
    const storageResult = storeLicense(
      extractResult.data,
      licFileBuffer,
      encryptionKey
    );

    if (!storageResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: storageResult.error || 'Failed to store license',
        },
        { status: 500 }
      );
    }

    // Process renewal (invalidate old license, create audit log)
    const renewalResult = await processRenewal(machineId, licFileBuffer);

    if (!renewalResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: renewalResult.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Renewal .LIC file applied successfully',
      licenseData: {
        licenseKey: extractResult.data.licenseKey,
        expiresAt: extractResult.data.expiresAt,
        modules: extractResult.data.modules,
      },
    });
  } catch (error) {
    console.error('Error applying renewal .LIC file:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
