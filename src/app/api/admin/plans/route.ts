/**
 * GET /api/admin/plans - Get all purchase plans
 * POST /api/admin/plans - Create new plan
 */

import { serverDb } from '@/lib/db/server-database';
import type { PurchasePlan } from '@/lib/db/schema';

export async function GET(request: Request) {
  try {
    const plans = serverDb.getAll<PurchasePlan>('purchase_plans');
    return Response.json({
      plans,
      total: plans.length,
    });
  } catch (error) {
    console.error('Get plans error:', error);
    return Response.json(
      { error: 'Failed to get plans' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      name, 
      description, 
      price, 
      validityType,
      validityDays, 
      lifetimeYears,
      maxPrescriptions, 
      unlimitedPrescriptions, 
      maxPatients, 
      unlimitedPatients, 
      modules 
    } = body;

    if (!name || price === undefined) {
      return Response.json(
        { error: 'Name and price are required' },
        { status: 400 }
      );
    }

    // Calculate validity days based on type
    let finalValidityDays = validityDays || 365;
    if (validityType === 'lifetime') {
      // Convert lifetime years to days (e.g., 10 years = 3650 days)
      finalValidityDays = (lifetimeYears || 10) * 365;
    }

    // Create plan
    const plan = serverDb.create('purchase_plans', {
      name,
      description,
      price,
      validityDays: finalValidityDays,
      maxPrescriptions: unlimitedPrescriptions ? -1 : (maxPrescriptions || 1000),
      maxPatients: unlimitedPatients ? -1 : (maxPatients || 100),
      modules: modules || [],
    }) as PurchasePlan;

    return Response.json(plan, { status: 201 });
  } catch (error) {
    console.error('Create plan error:', error);
    return Response.json(
      { error: 'Failed to create plan' },
      { status: 500 }
    );
  }
}
