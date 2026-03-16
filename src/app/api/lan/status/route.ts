/**
 * LAN Status API
 * Returns current LAN server status and peer information
 */

import { NextRequest, NextResponse } from 'next/server';
import { getLANServer } from '@/lib/lan-server';

export async function GET(request: NextRequest) {
  const lanServer = getLANServer();

  if (!lanServer) {
    return NextResponse.json({
      enabled: false,
      message: 'LAN mode is not enabled'
    });
  }

  const mainServer = lanServer.getMainServer();
  const peers = lanServer.getPeers();
  const isMain = lanServer.isMain();

  return NextResponse.json({
    enabled: true,
    isMainServer: isMain,
    mainServer: mainServer ? {
      id: mainServer.id,
      hostname: mainServer.hostname,
      ip: mainServer.ip,
      port: mainServer.port,
      timestamp: mainServer.timestamp
    } : null,
    peers: peers.map(peer => ({
      id: peer.id,
      hostname: peer.hostname,
      ip: peer.ip,
      port: peer.port,
      timestamp: peer.timestamp,
      isMain: peer.isMain
    })),
    serverURL: lanServer.getServerURL(),
    timestamp: Date.now()
  });
}
