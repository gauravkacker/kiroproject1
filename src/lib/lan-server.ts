/**
 * LAN Server Election and Discovery
 * Handles server election, discovery, and failover for multi-computer setup
 */

import { createServer } from 'http';
import { EventEmitter } from 'events';
import os from 'os';

interface ServerInfo {
  id: string;
  hostname: string;
  ip: string;
  port: number;
  timestamp: number;
  isMain: boolean;
}

class LANServerManager extends EventEmitter {
  private serverId: string;
  private serverPort: number;
  private discoveryPort: number = 5555;
  private mainServer: ServerInfo | null = null;
  private peers: Map<string, ServerInfo> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private discoveryServer: any = null;
  private isMainServer: boolean = false;
  private electionInProgress: boolean = false;

  constructor(port: number = 3000) {
    super();
    this.serverId = `${os.hostname()}-${Date.now()}`;
    this.serverPort = port;
  }

  /**
   * Get local IP address
   */
  private getLocalIP(): string {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        // Skip internal and non-IPv4 addresses
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    return 'localhost';
  }

  /**
   * Get server info
   */
  private getServerInfo(): ServerInfo {
    return {
      id: this.serverId,
      hostname: os.hostname(),
      ip: this.getLocalIP(),
      port: this.serverPort,
      timestamp: Date.now(),
      isMain: this.isMainServer
    };
  }

  /**
   * Start discovery server
   */
  startDiscovery(): void {
    const dgram = require('dgram');
    const server = dgram.createUdpSocket();

    server.on('message', (msg: Buffer, rinfo: any) => {
      try {
        const data = JSON.parse(msg.toString());
        
        // Ignore own messages
        if (data.id === this.serverId) return;

        // Update peer info
        this.peers.set(data.id, data);
        this.emit('peer-discovered', data);

        // If we're not main server and received main server info, update it
        if (!this.isMainServer && data.isMain) {
          this.mainServer = data;
          this.emit('main-server-found', data);
        }

        // If we're main server and received another main server claim, trigger election
        if (this.isMainServer && data.isMain && data.timestamp < this.getServerInfo().timestamp) {
          this.triggerElection();
        }
      } catch (e) {
        console.error('[LAN] Error parsing discovery message:', e);
      }
    });

    server.bind(this.discoveryPort, () => {
      console.log(`[LAN] Discovery server listening on port ${this.discoveryPort}`);
    });

    this.discoveryServer = server;
  }

  /**
   * Broadcast server info
   */
  private broadcast(): void {
    const dgram = require('dgram');
    const client = dgram.createUdpSocket();
    const message = Buffer.from(JSON.stringify(this.getServerInfo()));

    // Broadcast to local network
    const broadcastAddr = this.getBroadcastAddress();
    client.send(message, 0, message.length, this.discoveryPort, broadcastAddr, (err: any) => {
      if (err) {
        console.error('[LAN] Broadcast error:', err);
      }
      client.close();
    });
  }

  /**
   * Get broadcast address
   */
  private getBroadcastAddress(): string {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name] || []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          // Calculate broadcast address
          const parts = iface.address.split('.');
          parts[3] = '255';
          return parts.join('.');
        }
      }
    }
    return '255.255.255.255';
  }

  /**
   * Start heartbeat
   */
  startHeartbeat(): void {
    // Broadcast every 5 seconds
    this.heartbeatInterval = setInterval(() => {
      this.broadcast();
      this.checkPeerHealth();
    }, 5000);

    // Initial broadcast
    this.broadcast();
  }

  /**
   * Check peer health and remove dead peers
   */
  private checkPeerHealth(): void {
    const now = Date.now();
    const timeout = 15000; // 15 seconds

    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.timestamp > timeout) {
        console.log(`[LAN] Peer ${peer.hostname} (${peer.ip}) is dead, removing`);
        this.peers.delete(id);
        this.emit('peer-dead', peer);

        // If main server is dead, trigger election
        if (this.mainServer && this.mainServer.id === id) {
          console.log('[LAN] Main server is dead, triggering election');
          this.mainServer = null;
          this.triggerElection();
        }
      }
    }
  }

  /**
   * Trigger server election
   */
  triggerElection(): void {
    if (this.electionInProgress) return;
    this.electionInProgress = true;

    console.log('[LAN] Starting server election...');

    // Collect all servers (including self)
    const allServers = [this.getServerInfo(), ...Array.from(this.peers.values())];

    // Sort by timestamp (oldest first) - first server to start wins
    allServers.sort((a, b) => a.timestamp - b.timestamp);

    const winner = allServers[0];

    if (winner.id === this.serverId) {
      console.log('[LAN] I am the new main server!');
      this.isMainServer = true;
      this.mainServer = this.getServerInfo();
      this.emit('elected-as-main', this.getServerInfo());
    } else {
      console.log(`[LAN] ${winner.hostname} (${winner.ip}) is the main server`);
      this.isMainServer = false;
      this.mainServer = winner;
      this.emit('main-server-elected', winner);
    }

    this.electionInProgress = false;
  }

  /**
   * Get main server info
   */
  getMainServer(): ServerInfo | null {
    return this.mainServer;
  }

  /**
   * Get all peers
   */
  getPeers(): ServerInfo[] {
    return Array.from(this.peers.values());
  }

  /**
   * Check if this is main server
   */
  isMain(): boolean {
    return this.isMainServer;
  }

  /**
   * Get server URL
   */
  getServerURL(): string {
    if (this.mainServer) {
      return `http://${this.mainServer.ip}:${this.mainServer.port}`;
    }
    return `http://${this.getLocalIP()}:${this.serverPort}`;
  }

  /**
   * Stop all services
   */
  stop(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    if (this.discoveryServer) {
      this.discoveryServer.close();
    }
  }
}

// Singleton instance
let lanManager: LANServerManager | null = null;

export function initLANServer(port: number = 3000): LANServerManager {
  if (!lanManager) {
    lanManager = new LANServerManager(port);
    lanManager.startDiscovery();
    lanManager.startHeartbeat();

    // Trigger initial election after 2 seconds
    setTimeout(() => {
      lanManager!.triggerElection();
    }, 2000);
  }
  return lanManager;
}

export function getLANServer(): LANServerManager | null {
  return lanManager;
}

export type { ServerInfo };
