import { NextRequest, NextResponse } from 'next/server';
import { detectOsReinstall, validateOsReinstallRecovery } from '@/lib/machine-binding/os-reinstall-detector';
import { deriveKeyFromPassphrase } from '@/lib/machine-binding/encryption';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { machineId, passphrase } = body;

    if (!machineId || !passphrase) {
      return NextResponse.json(
        { error: 'Missing required fields: machineId, passphrase' },
        { status: 400 }
      );
    }

    // Derive encryption key from passphrase
    const encryptionKey = deriveKeyFromPassphrase(passphrase);

    // Detect OS reinstall
    const detectionResult = detectOsReinstall(machineId, encryptionKey);

    // Validate recovery possibility
    const recoveryResult = validateOsReinstallRecovery(machineId, encryptionKey);

    return NextResponse.json({
      osReinstallDetected: detectionResult.osReinstallDetected,
      currentOsHash: detectionResult.currentOsHash,
      storedOsHash: detectionResult.storedOsHash,
      message: detectionResult.message,
      canRecover: recoveryResult.canRecover,
      recoveryReason: recoveryResult.reason,
    });
  } catch (error) {
    console.error('Error detecting OS reinstall:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to detect OS reinstall' },
      { status: 500 }
    );
  }
}
