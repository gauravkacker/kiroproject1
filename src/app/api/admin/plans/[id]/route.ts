/**
 * GET /api/admin/plans/:id - Get plan details
 * PUT /api/admin/plans/:id - Update plan
 * DELETE /api/admin/plans/:id - Delete plan
 */

import { serverDb } from '@/lib/db/server-database';
import type { PurchasePlan } from '@/lib/db/schema';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const plan = serverDb.getById<PurchasePlan>('purchase_plans', id);
    if (!plan) {
      return Response.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    return Response.json({ plan });
  } catch (error) {
    console.error('Get plan error:', error);
    return Response.json(
      { error: 'Failed to get plan' },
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
    const plan = serverDb.getById<PurchasePlan>('purchase_plans', id);
    if (!plan) {
      return Response.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, description, price, validityDays, maxPrescriptions, modules } = body;

    // Update plan
    const updated = serverDb.update('purchase_plans', id, {
      name: name || plan.name,
      description: description !== undefined ? description : plan.description,
      price: price !== undefined ? price : plan.price,
      validityDays: validityDays || plan.validityDays,
      maxPrescriptions: maxPrescriptions || plan.maxPrescriptions,
      modules: modules || plan.modules,
    }) as PurchasePlan;

    return Response.json({ plan: updated });
  } catch (error) {
    console.error('Update plan error:', error);
    return Response.json(
      { error: 'Failed to update plan' },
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
    const plan = serverDb.getById<PurchasePlan>('purchase_plans', id);
    if (!plan) {
      return Response.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    // Delete plan
    serverDb.delete('purchase_plans', id);

    return Response.json({ success: true });
  } catch (error) {
    console.error('Delete plan error:', error);
    return Response.json(
      { error: 'Failed to delete plan' },
      { status: 500 }
    );
  }
}
