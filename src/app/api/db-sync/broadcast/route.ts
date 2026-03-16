/**
 * Database Sync Broadcast Endpoint
 * Client servers receive updates from main server
 */

import { NextRequest, NextResponse } from 'next/server';
import type { SyncOperation } from '@/lib/db-sync';

export async function POST(request: NextRequest) {
  try {
    const operation: SyncOperation = await request.json();

    console.log('[DB Sync Broadcast] Received operation:', {
      type: operation.type,
      collection: operation.collection,
      serverId: operation.serverId
    });

    // Apply operation to local database
    await applyOperationLocally(operation);

    return NextResponse.json({
      success: true,
      operationId: operation.id
    });
  } catch (error) {
    console.error('[DB Sync Broadcast] Error:', error);
    return NextResponse.json(
      { error: 'Failed to apply broadcast operation' },
      { status: 500 }
    );
  }
}

/**
 * Apply operation to local database
 */
async function applyOperationLocally(operation: SyncOperation): Promise<void> {
  const { 
    patientDb, 
    appointmentDb, 
    billingQueueDb, 
    medicineBillDb,
    feeHistoryDb
  } = await import('@/lib/db/database');

  const { collection, type, data } = operation;

  try {
    switch (collection) {
      case 'patients':
        if (type === 'create') patientDb.create(data);
        else if (type === 'update') patientDb.update(data.id, data);
        else if (type === 'delete') patientDb.delete(data.id);
        break;

      case 'appointments':
        if (type === 'create') appointmentDb.create(data);
        else if (type === 'update') appointmentDb.update(data.id, data);
        else if (type === 'delete') appointmentDb.delete(data.id);
        break;

      case 'billing':
        if (type === 'create') billingQueueDb.create(data);
        else if (type === 'update') billingQueueDb.update(data.id, data);
        else if (type === 'delete') billingQueueDb.delete(data.id);
        break;

      case 'medicine-bills':
        if (type === 'create') medicineBillDb.create(data);
        else if (type === 'update') medicineBillDb.update(data.id, data);
        else if (type === 'delete') medicineBillDb.delete(data.id);
        break;

      case 'fee-history':
        if (type === 'create') feeHistoryDb.create(data);
        break;

      default:
        console.warn('[DB Sync Broadcast] Unknown collection:', collection);
    }

    console.log('[DB Sync Broadcast] Operation applied successfully');
  } catch (error) {
    console.error('[DB Sync Broadcast] Error applying to database:', error);
    throw error;
  }
}
