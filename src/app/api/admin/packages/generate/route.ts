/**
 * POST /api/admin/packages/generate - Generate deployment package
 */

import { serverDb } from '@/lib/db/server-database';
import type { Customer, License } from '@/lib/db/schema';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerId, packageType, modules } = body;

    if (!customerId || !packageType) {
      return Response.json(
        { error: 'Customer ID and package type are required' },
        { status: 400 }
      );
    }

    // Verify customer exists
    const customer = serverDb.getById<Customer>('customers', customerId);
    if (!customer) {
      return Response.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Get customer's license
    const licenses = serverDb.getAll<License>('licenses');
    const license = licenses.find((l) => l.customerId === customerId && l.status === 'active');
    if (!license) {
      return Response.json(
        { error: 'No active license found for customer' },
        { status: 404 }
      );
    }

    // Generate package metadata
    const packageId = `pkg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const packageData = {
      id: packageId,
      customerId,
      licenseKey: license.licenseKey,
      packageType,
      modules: modules || license.modules,
      createdAt: new Date(),
      expiresAt: license.expiresAt,
    };

    // Store package metadata
    serverDb.create('packages', packageData);

    // Generate instructions based on package type
    let instructions = '';
    switch (packageType) {
      case 'pm2':
        instructions = `
# PM2 Bundle Installation

1. Extract the bundle: tar -xzf clinic-app-pm2.tar.gz
2. Navigate to directory: cd clinic-app
3. Install dependencies: npm install
4. Start with PM2: pm2 start ecosystem.config.js
5. Save PM2 config: pm2 save
6. Setup auto-start: pm2 startup

License Key: ${license.licenseKey}
Expires: ${license.expiresAt?.toISOString()}
        `;
        break;
      case 'exe':
        instructions = `
# Windows EXE Installation

1. Download the installer: clinic-app-setup.exe
2. Run the installer and follow the wizard
3. Choose installation directory
4. License key will be pre-configured
5. Application will auto-start on boot

License Key: ${license.licenseKey}
Expires: ${license.expiresAt?.toISOString()}
        `;
        break;
      case 'portable':
        instructions = `
# Portable Executable

1. Download: clinic-app-portable.exe
2. No installation needed
3. Run directly from any location
4. License key is embedded
5. All data stored in local directory

License Key: ${license.licenseKey}
Expires: ${license.expiresAt?.toISOString()}
        `;
        break;
    }

    // Log audit
    serverDb.create('license_audit_log', {
      licenseId: license.id,
      customerId,
      action: `Package generated: ${packageType}`,
      performedBy: 'admin',
    });

    return Response.json(
      {
        packageId,
        packageType,
        licenseKey: license.licenseKey,
        downloadUrl: `/api/admin/packages/${packageId}/download`,
        instructions,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Generate package error:', error);
    return Response.json(
      { error: 'Failed to generate package' },
      { status: 500 }
    );
  }
}
