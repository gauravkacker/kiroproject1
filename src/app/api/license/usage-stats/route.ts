/**
 * GET /api/license/usage-stats - Get license usage statistics
 */

import { serverDb } from '@/lib/db/server-database';
import type { License, LicenseUsage } from '@/lib/db/schema';

export async function GET(request: Request) {
  try {
    // Get the active license
    const licenses = serverDb.getAll<License>('licenses');
    const activeLicense = licenses.find(l => l.status === 'active');

    if (!activeLicense) {
      return Response.json({
        hasLicense: false,
        isValid: false,
      });
    }

    // Get license usage
    const usageRecords = serverDb.getAll<LicenseUsage>('license_usage');
    const usage = usageRecords.find(u => u.licenseId === activeLicense.id);

    // Calculate days remaining
    let daysRemaining: number | null = null;
    let isLifetime = false;
    
    if (activeLicense.expiresAt) {
      const now = new Date();
      const expiresAt = new Date(activeLicense.expiresAt);
      const diffTime = expiresAt.getTime() - now.getTime();
      daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Check if it's a lifetime license (10+ years)
      if (activeLicense.validityDays && activeLicense.validityDays >= 3650) {
        isLifetime = true;
      }
    }

    // Calculate prescriptions remaining
    const prescriptionsUsed = usage?.prescriptionsUsed || 0;
    const maxPrescriptions = activeLicense.maxPrescriptions || 0;
    const prescriptionsRemaining = maxPrescriptions === -1 
      ? null // Unlimited
      : Math.max(0, maxPrescriptions - prescriptionsUsed);

    // Get patient count (from doctor_patients table)
    const patients = serverDb.getAll('doctor_patients');
    const patientsCreated = patients.length;
    const maxPatients = activeLicense.maxPrescriptions || 0; // Note: Using maxPrescriptions as proxy, should be maxPatients in schema
    const patientsRemaining = maxPatients === -1
      ? null // Unlimited
      : Math.max(0, maxPatients - patientsCreated);

    return Response.json({
      hasLicense: true,
      isValid: activeLicense.status === 'active' && (daysRemaining === null || daysRemaining > 0),
      isLifetime,
      licenseKey: activeLicense.licenseKey,
      expiresAt: activeLicense.expiresAt,
      daysRemaining,
      prescriptionsUsed,
      maxPrescriptions,
      prescriptionsRemaining,
      patientsCreated,
      maxPatients,
      patientsRemaining,
      modules: activeLicense.modules || [],
    });
  } catch (error) {
    console.error('Get usage stats error:', error);
    return Response.json(
      { error: 'Failed to get usage stats' },
      { status: 500 }
    );
  }
}
