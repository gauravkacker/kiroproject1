/**
 * API Route: Get Renewal Information
 * Retrieves current license information for renewal
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRenewalInfo } from '@/lib/machine-binding/license-renewal';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const machineId = searchParams.get('machineId');

    // Validate required fields
    if (!machineId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required parameter: machineId',
        },
        { status: 400 }
      );
    }

    // Get renewal information
    const result = await getRenewalInfo(machineId);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: result.error || 'Failed to get renewal information',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      info: result.info,
    });
  } catch (error) {
    console.error('Error getting renewal information:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
