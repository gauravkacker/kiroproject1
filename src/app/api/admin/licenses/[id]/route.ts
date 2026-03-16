/**
 * GET /api/admin/licenses/:id - Get license details
 * PUT /api/admin/licenses/:id - Update license
 * DELETE /api/admin/licenses/:id - Delete license
 */

import { serverDb } from '@/lib/db/server-database';
import { invalidateCache } from '@/lib/license-validator';
import type { License, LicenseUsage } from '@/lib/db/schema';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const license = serverDb.getById<License>('licenses', id);
    if (!license) {
      return Response.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    // Get usage info
    const usages = serverDb.getAll<LicenseUsage>('license_usage');
    const usage = usages.find((u) => u.licenseId === id);

    return Response.json({
      license: {
        ...license,
        usage,
      },
    });
  } catch (error) {
    console.error('Get license error:', error);
    return Response.json(
      { error: 'Failed to get license' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const license = serverDb.getById<License>('licenses', id);
    if (!license) {
      return Response.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { status, modules } = body;

    // Update license
    const updated = serverDb.update('licenses', id, {
      status: status || license.status,
      modules: modules || license.modules,
    }) as License;

    // Invalidate cache
    invalidateCache(license.licenseKey);

    // Log audit
    serverDb.create('license_audit_log', {
      licenseId: id,
      customerId: license.customerId,
      action: `License updated: status=${status}, modules=${modules?.length || 0}`,
      performedBy: 'admin',
    });

    return Response.json({ license: updated });
  } catch (error) {
    console.error('Update license error:', error);
    return Response.json(
      { error: 'Failed to update license' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const license = serverDb.getById<License>('licenses', id);
    if (!license) {
      return Response.json(
        { error: 'License not found' },
        { status: 404 }
      );
    }

    // Delete license
    serverDb.delete('licenses', id);

    // Invalidate cache
    invalidateCache(license.licenseKey);

    // Log audit
    serverDb.create('license_audit_log', {
      licenseId: id,
      customerId: license.customerId,
      action: 'License deleted',
      performedBy: 'admin',
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Delete license error:', error);
    return Response.json(
      { error: 'Failed to delete license' },
      { status: 500 }
    );
  }
}
