/**
 * GET /api/admin/customers - Get all customers
 * POST /api/admin/customers - Create new customer
 */

import { serverDb } from '@/lib/db/server-database';
import { generateKey } from '@/lib/license-key-generator';
import type { Customer, License, PurchasePlan } from '@/lib/db/schema';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';

    let customers = serverDb.getAll<Customer>('customers');

    // Filter by search
    if (search) {
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Paginate
    const total = customers.length;
    const start = (page - 1) * limit;
    const paginatedCustomers = customers.slice(start, start + limit);

    return Response.json({
      customers: paginatedCustomers,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get customers error:', error);
    return Response.json(
      { error: 'Failed to get customers' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, clinicName, address, planId } = body;

    console.log('POST /api/admin/customers - Creating customer:', { name, email });

    if (!name || !email) {
      return Response.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    // Check if customer already exists
    const existingCustomers = serverDb.getAll<Customer>('customers');
    console.log('Existing customers count:', existingCustomers.length);
    
    if (existingCustomers.some((c) => c.email === email)) {
      return Response.json(
        { error: 'Customer with this email already exists' },
        { status: 409 }
      );
    }

    // Create customer
    const customer = serverDb.create('customers', {
      name,
      email,
      phone,
      clinicName,
      address,
      purchasePlanId: planId,
      status: 'active',
    }) as Customer;

    console.log('Customer created:', customer.id);

    // Generate license key
    const licenseKey = generateKey(customer.id, planId || 'default', 'time');

    // Get plan details
    const plans = serverDb.getAll<PurchasePlan>('purchase_plans');
    const plan = plans.find((p) => p.id === planId);

    // Create license
    const license = serverDb.create('licenses', {
      customerId: customer.id,
      licenseKey,
      validityType: 'time',
      validityDays: plan?.validityDays || 365,
      maxPrescriptions: plan?.maxPrescriptions || 1000,
      modules: plan?.modules || [],
      activatedAt: new Date(),
      expiresAt: new Date(Date.now() + (plan?.validityDays || 365) * 24 * 60 * 60 * 1000),
      status: 'active',
    }) as License;

    console.log('License created:', license.id);

    // Create license usage record
    serverDb.create('license_usage', {
      licenseId: license.id,
      prescriptionsUsed: 0,
      daysUsed: 0,
    });

    // Log audit
    serverDb.create('license_audit_log', {
      licenseId: license.id,
      customerId: customer.id,
      action: 'Customer created and license generated',
      performedBy: 'admin',
    });

    console.log('Customer and license creation complete');

    return Response.json(
      {
        customer,
        license: {
          id: license.id,
          licenseKey,
          expiresAt: license.expiresAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create customer error:', error);
    return Response.json(
      { error: 'Failed to create customer' },
      { status: 500 }
    );
  }
}
