import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

const WA_SERVER = process.env.WHATSAPP_SERVER_URL || 'http://localhost:3001';

// Keep reference to the process so we don't spawn duplicates
declare global {
  var __waProcess: ReturnType<typeof spawn> | null;
}
globalThis.__waProcess = globalThis.__waProcess ?? null;

export async function POST() {
  // Check if already running
  try {
    const res = await fetch(`${WA_SERVER}/status`, { cache: 'no-store' });
    const data = await res.json();
    if (!data.error && data.status) {
      return NextResponse.json({ success: true, message: 'Already running', alreadyRunning: true });
    }
  } catch {
    // Not running, proceed to start
  }

  // Don't spawn if we already have a reference
  if (globalThis.__waProcess && !globalThis.__waProcess.killed) {
    return NextResponse.json({ success: true, message: 'Process already started', alreadyRunning: true });
  }

  try {
    const serverPath = path.join(process.cwd(), 'whatsapp-server.js');

    const child = spawn('node', [serverPath], {
      detached: false,
      stdio: 'pipe',
      env: {
        ...process.env,
        WHATSAPP_SERVER_PORT: '3001',
      },
    });

    globalThis.__waProcess = child;

    child.stdout?.on('data', (data) => {
      console.log('[WhatsApp Server]', data.toString().trim());
    });

    child.stderr?.on('data', (data) => {
      console.error('[WhatsApp Server Error]', data.toString().trim());
    });

    child.on('exit', (code) => {
      console.log(`[WhatsApp Server] Exited with code ${code}`);
      globalThis.__waProcess = null;
    });

    // Wait up to 3 seconds for it to be reachable
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 500));
      try {
        const res = await fetch(`${WA_SERVER}/status`, { cache: 'no-store' });
        if (res.ok) {
          return NextResponse.json({ success: true, message: 'WhatsApp server started' });
        }
      } catch {}
    }

    return NextResponse.json({ success: true, message: 'Server starting, please wait...' });
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error }, { status: 500 });
  }
}

export async function DELETE() {
  if (globalThis.__waProcess && !globalThis.__waProcess.killed) {
    globalThis.__waProcess.kill();
    globalThis.__waProcess = null;
  }
  return NextResponse.json({ success: true, message: 'WhatsApp server stopped' });
}
