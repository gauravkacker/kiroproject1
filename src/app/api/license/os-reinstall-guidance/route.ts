import { NextRequest, NextResponse } from 'next/server';
import { getReinstallGuidance } from '@/lib/machine-binding/os-reinstall-detector';

export async function GET(request: NextRequest) {
  try {
    const guidance = getReinstallGuidance();

    return NextResponse.json({
      success: true,
      guidance,
    });
  } catch (error) {
    console.error('Error getting OS reinstall guidance:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get guidance' },
      { status: 500 }
    );
  }
}
