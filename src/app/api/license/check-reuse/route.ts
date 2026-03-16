/**
 * License Reuse Check API
 * Checks if a .LIC file is being used on a different machine
 */

import { NextRequest, NextResponse } from 'next/server';
import { detectReuseAttempt } from '@/lib/machine-binding/reuse-detector';
import { generateEncryptionKey } from '@/lib/machine-binding/encryption';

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

    // Detect reuse attempt
    const reuseDetection = detectReuseAttempt(
      licFileBuffer,
      machineId,
      encryptionKey
    );

    if (reuseDetection.error) {
      return NextResponse.json(
        {
          success: false,
          error: reuseDetection.error,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        isReuse: reuseDetection.isReuse,
        machineMatch: reuseDetection.machineMatch,
        licenseKey: reuseDetection.licenseKey,
        details: {
          originalMachineIdHash: reuseDetection.originalMachineIdHash,
          currentMachineIdHash: reuseDetection.currentMachineIdHash,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error checking license reuse:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Reuse check failed',
      },
      { status: 500 }
    );
  }
}
