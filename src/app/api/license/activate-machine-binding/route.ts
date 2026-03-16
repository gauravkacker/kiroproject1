/**
 * Machine-Binding License Activation API
 * Activates a license by validating the .LIC file and binding it to the current machine
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateLicense } from '@/lib/machine-binding/license-binding';
import { parseLicFile } from '@/lib/machine-binding/lic-file';
import { generateEncryptionKey } from '@/lib/machine-binding/encryption';
import {
  detectReuseAttempt,
  blockActivationOnReuse,
  notifyAdminOfReuse,
  logReuseAttempt,
} from '@/lib/machine-binding/reuse-detector';
import fs from 'fs';
import path from 'path';

// Get encryption key from environment or generate one
function getEncryptionKey(): Buffer {
  const keyEnv = process.env.LICENSE_ENCRYPTION_KEY;
  if (keyEnv) {
    return Buffer.from(keyEnv, 'base64');
  }

  // For development, generate a key (in production, use environment variable)
  console.warn(
    'LICENSE_ENCRYPTION_KEY not set. Using generated key (not recommended for production)'
  );
  return generateEncryptionKey();
}

// Store license locally
function storeLicenseLocally(licenseData: any): boolean {
  try {
    const licenseDir = path.join(process.cwd(), '.license-data');
    if (!fs.existsSync(licenseDir)) {
      fs.mkdirSync(licenseDir, { recursive: true });
    }

    const licenseFile = path.join(licenseDir, 'license.json');
    fs.writeFileSync(
      licenseFile,
      JSON.stringify(
        {
          ...licenseData,
          activatedAt: new Date().toISOString(),
        },
        null,
        2
      )
    );

    return true;
  } catch (error) {
    console.error('Error storing license locally:', error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { machineId, licenseFile } = body;

    if (!machineId || !licenseFile) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: machineId, licenseFile',
        },
        { status: 400 }
      );
    }

    // Convert base64 to buffer if needed
    let licFileBuffer: Buffer;
    if (typeof licenseFile === 'string') {
      try {
        licFileBuffer = Buffer.from(licenseFile, 'base64');
      } catch (error) {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid license file format',
          },
          { status: 400 }
        );
      }
    } else {
      licFileBuffer = licenseFile;
    }

    // Get encryption key
    const encryptionKey = getEncryptionKey();

    // STEP 1: Detect reuse attempt before validation
    const reuseDetection = detectReuseAttempt(
      licFileBuffer,
      machineId,
      encryptionKey
    );

    // If reuse is detected, block activation and log attempt
    if (reuseDetection.isReuse) {
      const blockResult = blockActivationOnReuse(
        reuseDetection.licenseKey,
        machineId,
        reuseDetection.originalMachineIdHash
      );

      // Get the reuse attempt log
      const attemptLog = logReuseAttempt(
        reuseDetection.licenseKey,
        reuseDetection.originalMachineIdHash,
        machineId,
        request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
        'License reuse detected during activation'
      );

      // Notify admin
      notifyAdminOfReuse(reuseDetection.licenseKey, attemptLog);

      return NextResponse.json(
        {
          success: false,
          error: blockResult.message,
          details: blockResult.userGuidance,
          reuseDetected: true,
        },
        { status: 403 }
      );
    }

    // STEP 2: Parse .LIC file to extract license data
    const parseResult = parseLicFile(licFileBuffer, encryptionKey);

    if (!parseResult.data) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error || 'Failed to parse license file',
          errorCode: 'PARSE_ERROR',
        },
        { status: 400 }
      );
    }

    const licenseData = parseResult.data;

    // STEP 3: Validate license using unified validation function
    // This handles both v1.0 (single-PC) and v2.0 (multi-PC) formats
    const validationResult = validateLicense(
      licFileBuffer,
      machineId,
      encryptionKey
    );

    if (!validationResult.valid) {
      // Return enhanced error for MACHINE_NOT_AUTHORIZED
      if (validationResult.errorCode === 'MACHINE_NOT_AUTHORIZED') {
        return NextResponse.json(
          {
            success: false,
            error: validationResult.error,
            errorCode: validationResult.errorCode,
            machineId: validationResult.currentMachineId,
            licenseType: validationResult.licenseType,
            authorizedMachineCount: validationResult.authorizedMachineCount,
            maxMachines: validationResult.maxMachines,
            guidance: 'Please send your Machine ID to your administrator to add it to your license.',
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: validationResult.error || 'License validation failed',
          errorCode: validationResult.errorCode,
        },
        { status: 400 }
      );
    }

    // STEP 4: Track last activation timestamp for this Machine ID
    const activationTimestamp = new Date().toISOString();

    // Store license locally with activation info
    const licenseDataToStore = {
      licenseKey: licenseData.licenseKey,
      customerId: licenseData.customerId,
      machineId: validationResult.currentMachineId,
      licenseType: validationResult.licenseType,
      authorizedMachineCount: validationResult.authorizedMachineCount,
      maxMachines: validationResult.maxMachines,
      modules: licenseData.modules,
      expiresAt: licenseData.expiresAt.toISOString(),
      maxPrescriptions: licenseData.maxPrescriptions,
      activatedAt: activationTimestamp,
      lastActivation: activationTimestamp,
      formatVersion: licenseData.formatVersion,
    };

    const stored = storeLicenseLocally(licenseDataToStore);

    if (!stored) {
      console.warn('Failed to store license locally, but validation passed');
    }

    // Calculate remaining days
    const remainingDays = Math.ceil(
      (licenseData.expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );

    // Return success with multi-PC license information
    const successMessage = validationResult.licenseType === 'multi-pc' 
      ? `License activated successfully. This is a multi-PC license (${validationResult.authorizedMachineCount} of ${validationResult.maxMachines} PCs authorized). All authorized PCs can run simultaneously.`
      : 'License activated successfully';

    return NextResponse.json(
      {
        success: true,
        message: successMessage,
        licenseData: {
          licenseKey: licenseData.licenseKey,
          customerId: licenseData.customerId,
          machineId: validationResult.currentMachineId,
          licenseType: validationResult.licenseType,
          authorizedMachineCount: validationResult.authorizedMachineCount,
          maxMachines: validationResult.maxMachines,
          modules: licenseData.modules,
          expiresAt: licenseData.expiresAt.toISOString(),
          remainingDays,
          maxPrescriptions: licenseData.maxPrescriptions,
          activatedAt: activationTimestamp,
          formatVersion: licenseData.formatVersion,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error activating license:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Activation failed',
      },
      { status: 500 }
    );
  }
}
