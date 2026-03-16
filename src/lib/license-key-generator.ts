/**
 * License Key Generator
 * Generates, validates, and decodes license keys for the software delivery module
 */

import crypto from 'crypto';

export interface KeyData {
  customerId: string;
  planId: string;
  validityType: 'time' | 'usage' | 'hybrid';
  checksum: string;
}

/**
 * Generate a unique license key
 * Format: CLINIC-XXXXX-XXXXX-XXXXX-XXXXX
 */
export function generateKey(customerId: string, planId: string, validityType: 'time' | 'usage' | 'hybrid' = 'time'): string {
  const prefix = 'CLINIC';
  
  // Generate random segments
  const segment2 = generateRandomSegment();
  const segment3 = generateRandomSegment();
  const segment4 = generateRandomSegment();
  
  // Create data for checksum
  const data = `${customerId}${planId}${validityType}${segment2}${segment3}${segment4}`;
  const checksum = generateChecksum(data);
  
  return `${prefix}-${segment2}-${segment3}-${segment4}-${checksum}`;
}

/**
 * Generate a random 5-character segment using base32
 */
function generateRandomSegment(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let segment = '';
  for (let i = 0; i < 5; i++) {
    segment += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return segment;
}

/**
 * Generate checksum for license key validation
 */
function generateChecksum(data: string): string {
  const hash = crypto.createHash('sha256').update(data).digest('hex');
  // Take first 5 characters and convert to base32-like format
  return hash.substring(0, 5).toUpperCase();
}

/**
 * Validate license key format
 */
export function validateKeyFormat(key: string): boolean {
  const pattern = /^CLINIC-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/;
  return pattern.test(key);
}

/**
 * Decode license key to extract data
 */
export function decodeKey(key: string): KeyData | null {
  if (!validateKeyFormat(key)) {
    return null;
  }
  
  const parts = key.split('-');
  if (parts.length !== 5) {
    return null;
  }
  
  // For now, we store the segments but don't decode customer/plan info
  // In a real implementation, you'd encrypt/encode this data
  return {
    customerId: parts[1],
    planId: parts[2],
    validityType: 'time',
    checksum: parts[4],
  };
}

/**
 * Encode key data into a license key
 */
export function encodeKey(data: KeyData): string {
  return generateKey(data.customerId, data.planId, data.validityType);
}

/**
 * Verify license key checksum
 */
export function verifyKeyChecksum(key: string): boolean {
  if (!validateKeyFormat(key)) {
    return false;
  }
  
  const parts = key.split('-');
  const providedChecksum = parts[4];
  
  // Reconstruct data for checksum verification
  const data = `${parts[1]}${parts[2]}${parts[3]}`;
  const calculatedChecksum = generateChecksum(data);
  
  return providedChecksum === calculatedChecksum;
}
