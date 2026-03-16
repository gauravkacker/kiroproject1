/**
 * GET /api/admin/customers/:id - Get customer details
 * PUT /api/admin/customers/:id - Update customer
 * DELETE /api/admin/customers/:id - Delete customer
 */

import { serverDb } from '@/lib/db/server-database';
import type { Customer, License } from '@/lib/db/schema';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log('=== GET /api/admin/customers/:id ===');
    console.log('Requested customer ID:', id);
    
    const customer = serverDb.getById<Customer>('customers', id);
    console.log('Customer lookup result:', customer ? 'FOUND' : 'NOT FOUND');
    
    if (!customer) {
      return Response.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Get customer's licenses
    const licenses = serverDb.getAll<License>('licenses');
    const customerLicenses = licenses.filter((l) => l.customerId === customer.id);

    console.log('Customer licenses found:', customerLicenses.length);

    return Response.json({
      customer,
      licenses: customerLicenses,
    });
  } catch (error) {
    console.error('Get customer error:', error);
    return Response.json(
      { error: 'Failed to get customer' },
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
    const customer = serverDb.getById<Customer>('customers', id);
    if (!customer) {
      return Response.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, email, phone, clinicName, address, purchasePlanId } = body;

    // Check if email is already taken by another customer
    if (email && email !== customer.email) {
      const existingCustomers = serverDb.getAll<Customer>('customers');
      if (existingCustomers.some((c) => c.email === email && c.id !== customer.id)) {
        return Response.json(
          { error: 'Email already in use' },
          { status: 409 }
        );
      }
    }

    // Update customer
    const updated = serverDb.update('customers', id, {
      name: name || customer.name,
      email: email || customer.email,
      phone: phone !== undefined ? phone : customer.phone,
      clinicName: clinicName !== undefined ? clinicName : customer.clinicName,
      address: address !== undefined ? address : customer.address,
      purchasePlanId: purchasePlanId !== undefined ? purchasePlanId : customer.purchasePlanId,
    }) as Customer;

    // Log audit
    serverDb.create('license_audit_log', {
      customerId: id,
      action: 'Customer updated',
      performedBy: 'admin',
    });

    return Response.json({ customer: updated });
  } catch (error) {
    console.error('Update customer error:', error);
    return Response.json(
      { error: 'Failed to update customer' },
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
    const customer = serverDb.getById<Customer>('customers', id);
    if (!customer) {
      return Response.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Delete customer's licenses
    const licenses = serverDb.getAll<License>('licenses');
    licenses
      .filter((l) => l.customerId === id)
      .forEach((l) => {
        serverDb.delete('licenses', l.id);
      });

    // Delete customer
    serverDb.delete('customers', id);

    // Log audit
    serverDb.create('license_audit_log', {
      customerId: id,
      action: 'Customer deleted',
      performedBy: 'admin',
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Delete customer error:', error);
    return Response.json(
      { error: 'Failed to delete customer' },
      { status: 500 }
    );
  }
}
