/**
 * License Session Manager
 * Manages concurrent computer sessions for distributed license usage
 */

import { serverDb as db } from './db/server-database';
import type { License, ActiveComputerSession } from './db/schema';
import { getComputerInfo } from './server-utils';

const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const SESSION_TIMEOUT = 60000; // 60 seconds (2 missed heartbeats)

/**
 * Register a computer session for a license
 */
export function registerComputerSession(
  licenseId: string,
  userId?: string
): { success: boolean; session?: ActiveComputerSession; reason?: string } {
  const license = db.getById<License>('licenses', licenseId);
  if (!license) {
    return { success: false, reason: 'License not found' };
  }

  // Get active sessions
  const activeSessions = getActiveSessions(licenseId);
  
  // Get computer info
  const computerInfo = getComputerInfo();
  
  // Check if this computer already has a session
  const existingSession = activeSessions.find(
    (s) => s.computerName === computerInfo.name || s.computerIp === computerInfo.ip
  );
  
  if (existingSession) {
    // Update existing session
    const updated = db.update('active_computer_sessions', existingSession.id, {
      lastHeartbeat: new Date(),
      userId,
    } as Record<string, unknown>);
    return { success: true, session: updated as ActiveComputerSession };
  }
  
  // Check concurrent computer limit
  const maxComputers = license.maxConcurrentComputers || 5; // Default to 5 if not set
  if (activeSessions.length >= maxComputers) {
    return {
      success: false,
      reason: `License limit reached. Maximum ${maxComputers} computers can use this license simultaneously.`,
    };
  }
  
  // Create new session
  const session = db.create('active_computer_sessions', {
    licenseId,
    computerName: computerInfo.name,
    computerIp: computerInfo.ip,
    userId,
    lastHeartbeat: new Date(),
    connectedAt: new Date(),
  } as Record<string, unknown>);
  
  return { success: true, session: session as ActiveComputerSession };
}

/**
 * Update session heartbeat
 */
export function updateSessionHeartbeat(licenseId: string): boolean {
  const computerInfo = getComputerInfo();
  const sessions = db.getAll<ActiveComputerSession>('active_computer_sessions');
  
  const session = sessions.find(
    (s) =>
      s.licenseId === licenseId &&
      (s.computerName === computerInfo.name || s.computerIp === computerInfo.ip)
  );
  
  if (!session) {
    return false;
  }
  
  db.update('active_computer_sessions', session.id, {
    lastHeartbeat: new Date(),
  } as Record<string, unknown>);
  
  return true;
}

/**
 * Get active sessions for a license (excluding expired ones)
 */
export function getActiveSessions(licenseId: string): ActiveComputerSession[] {
  const sessions = db.getAll<ActiveComputerSession>('active_computer_sessions');
  const now = new Date();
  
  // Filter sessions for this license
  const licenseSessions = sessions.filter((s) => s.licenseId === licenseId);
  
  // Remove expired sessions
  const activeSessions = licenseSessions.filter((s) => {
    const lastHeartbeat = new Date(s.lastHeartbeat);
    const timeSinceHeartbeat = now.getTime() - lastHeartbeat.getTime();
    
    if (timeSinceHeartbeat > SESSION_TIMEOUT) {
      // Session expired, remove it
      db.delete('active_computer_sessions', s.id);
      return false;
    }
    
    return true;
  });
  
  return activeSessions;
}

/**
 * Unregister a computer session
 */
export function unregisterComputerSession(licenseId: string): boolean {
  const computerInfo = getComputerInfo();
  const sessions = db.getAll<ActiveComputerSession>('active_computer_sessions');
  
  const session = sessions.find(
    (s) =>
      s.licenseId === licenseId &&
      (s.computerName === computerInfo.name || s.computerIp === computerInfo.ip)
  );
  
  if (!session) {
    return false;
  }
  
  db.delete('active_computer_sessions', session.id);
  return true;
}

/**
 * Get session info for current computer
 */
export function getCurrentComputerSession(licenseId: string): ActiveComputerSession | null {
  const computerInfo = getComputerInfo();
  const sessions = getActiveSessions(licenseId);
  
  return (
    sessions.find(
      (s) => s.computerName === computerInfo.name || s.computerIp === computerInfo.ip
    ) || null
  );
}

/**
 * Check if license has available slots
 */
export function hasAvailableSlots(licenseId: string): boolean {
  const license = db.getById<License>('licenses', licenseId);
  if (!license) {
    return false;
  }
  
  const activeSessions = getActiveSessions(licenseId);
  const maxComputers = license.maxConcurrentComputers || 5;
  
  return activeSessions.length < maxComputers;
}

/**
 * Get license session statistics
 */
export function getLicenseSessionStats(licenseId: string): {
  activeComputers: number;
  maxComputers: number;
  availableSlots: number;
  sessions: ActiveComputerSession[];
} {
  const license = db.getById<License>('licenses', licenseId);
  const maxComputers = license?.maxConcurrentComputers || 5;
  const sessions = getActiveSessions(licenseId);
  
  return {
    activeComputers: sessions.length,
    maxComputers,
    availableSlots: Math.max(0, maxComputers - sessions.length),
    sessions,
  };
}

/**
 * Start heartbeat interval for current computer
 */
export function startHeartbeat(licenseId: string): NodeJS.Timeout {
  const interval = setInterval(() => {
    updateSessionHeartbeat(licenseId);
  }, HEARTBEAT_INTERVAL);
  
  return interval;
}

/**
 * Stop heartbeat and unregister session
 */
export function stopHeartbeat(licenseId: string, interval: NodeJS.Timeout): void {
  clearInterval(interval);
  unregisterComputerSession(licenseId);
}

/**
 * Clean up all expired sessions
 */
export function cleanupExpiredSessions(): number {
  const sessions = db.getAll<ActiveComputerSession>('active_computer_sessions');
  const now = new Date();
  let cleaned = 0;
  
  sessions.forEach((session) => {
    const lastHeartbeat = new Date(session.lastHeartbeat);
    const timeSinceHeartbeat = now.getTime() - lastHeartbeat.getTime();
    
    if (timeSinceHeartbeat > SESSION_TIMEOUT) {
      db.delete('active_computer_sessions', session.id);
      cleaned++;
    }
  });
  
  return cleaned;
}
