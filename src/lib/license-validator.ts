/**
 * License Validator
 * Core validation logic for license keys and module access
 */

import { db } from './db/database';
import type { License, LicenseUsage, Customer } from './db/schema';
import { validateKeyFormat, verifyKeyChecksum } from './license-key-generator';
import { calculateRemainingDays, getRemainingDaysInfo } from './machine-binding/remaining-days-calculator';

export interface LicenseData {
  valid: boolean;
  customer?: Customer;
  license?: License;
  modules: string[];
  expiresAt?: Date;
  daysRemaining?: number;
  isExpiringSoon?: boolean;
  prescriptionsRemaining?: number;
  reason?: string;
}

export interface ExpirationStatus {
  isExpired: boolean;
  daysRemaining: number;
  expiresAt?: Date;
}

// Cache for license validation (1 hour TTL)
const licenseCache = new Map<string, { data: LicenseData; timestamp: number }>();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

/**
 * Validate a license key
 * @param key - License key to validate
 * @param currentCustomerId - Optional: current customer ID to verify license ownership
 */
export async function validateLicense(key: string, currentCustomerId?: string): Promise<LicenseData> {
  // Check cache first
  const cached = licenseCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    // If customer ID is provided, verify it matches
    if (currentCustomerId && cached.data.customer?.id !== currentCustomerId) {
      return {
        valid: false,
        modules: [],
        reason: 'License does not belong to your customer account',
      };
    }
    return cached.data;
  }

  // Validate key format
  if (!validateKeyFormat(key)) {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: 'Invalid license key format',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Verify checksum
  if (!verifyKeyChecksum(key)) {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: 'License key checksum verification failed',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Find license in database
  const licenses = db.getAll<License>('licenses');
  const license = licenses.find((l) => l.licenseKey === key);

  if (!license) {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: 'License key not found',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Check if license is active
  if (license.status !== 'active') {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: `License is ${license.status}`,
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Get customer
  const customer = db.getById<Customer>('customers', license.customerId);
  if (!customer) {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: 'Customer not found',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Verify license belongs to current customer if provided
  if (currentCustomerId && license.customerId !== currentCustomerId) {
    const result: LicenseData = {
      valid: false,
      modules: [],
      reason: 'License does not belong to your customer account',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Check expiration
  const expirationStatus = checkExpiration(license.id);
  if (expirationStatus.isExpired) {
    const result: LicenseData = {
      valid: false,
      customer,
      license,
      modules: [],
      reason: 'License has expired',
    };
    licenseCache.set(key, { data: result, timestamp: Date.now() });
    return result;
  }

  // Get usage info
  const usages = db.getAll<LicenseUsage>('license_usage');
  const usage = usages.find((u) => u.licenseId === license.id);

  let prescriptionsRemaining = license.maxPrescriptions || 0;
  if (usage && license.maxPrescriptions) {
    prescriptionsRemaining = license.maxPrescriptions - usage.prescriptionsUsed;
  }

  // Get remaining days info
  const remainingDaysInfo = license.expiresAt 
    ? getRemainingDaysInfo(license.expiresAt)
    : undefined;

  const result: LicenseData = {
    valid: true,
    customer,
    license,
    modules: license.modules || [],
    expiresAt: license.expiresAt,
    daysRemaining: expirationStatus.daysRemaining,
    isExpiringSoon: remainingDaysInfo?.isExpiringSoon,
    prescriptionsRemaining,
  };

  licenseCache.set(key, { data: result, timestamp: Date.now() });
  return result;
}

/**
 * Check if a module is accessible for a license
 * @param licenseId - License ID to check
 * @param module - Module name to check access for
 * @param currentCustomerId - Optional: current customer ID to verify license ownership
 */
export function checkModuleAccess(licenseId: string, module: string, currentCustomerId?: string): boolean {
  const license = db.getById<License>('licenses', licenseId);
  if (!license) {
    return false;
  }

  // Verify license belongs to current customer if provided
  if (currentCustomerId && license.customerId !== currentCustomerId) {
    return false;
  }

  if (license.status !== 'active') {
    return false;
  }

  const expirationStatus = checkExpiration(licenseId);
  if (expirationStatus.isExpired) {
    return false;
  }

  return license.modules.includes(module);
}

/**
 * Track usage for a license
 */
export function trackUsage(licenseId: string, action: string): void {
  const usages = db.getAll<LicenseUsage>('license_usage');
  let usage = usages.find((u) => u.licenseId === licenseId);

  if (!usage) {
    // Create new usage record
    usage = db.create('license_usage', {
      licenseId,
      prescriptionsUsed: 0,
      daysUsed: 0,
    }) as LicenseUsage;
  }

  // Update usage based on action
  if (action === 'prescription') {
    usage.prescriptionsUsed += 1;
  }

  // Update last used time
  usage.lastUsedAt = new Date();
  usage.updatedAt = new Date();

  // Save updated usage
  db.update('license_usage', usage.id, usage as unknown as Record<string, unknown>);

  // Log audit
  const license = db.getById<License>('licenses', licenseId);
  if (license) {
    db.create('license_audit_log', {
      licenseId,
      customerId: license.customerId,
      action: `Usage tracked: ${action}`,
      performedBy: 'system',
    });
  }

  // Invalidate cache
  const licenses = db.getAll<License>('licenses');
  const lic = licenses.find((l) => l.id === licenseId);
  if (lic) {
    licenseCache.delete(lic.licenseKey);
  }
}

/**
 * Check license expiration status
 */
export function checkExpiration(licenseId: string): ExpirationStatus {
  const license = db.getById<License>('licenses', licenseId);
  if (!license || !license.expiresAt) {
    return {
      isExpired: false,
      daysRemaining: -1,
    };
  }

  const expiresAt = new Date(license.expiresAt);
  const daysRemaining = calculateRemainingDays(expiresAt);

  return {
    isExpired: daysRemaining === 0,
    daysRemaining,
    expiresAt,
  };
}

/**
 * Check if a license is valid
 */
export function isLicenseValid(licenseId: string): boolean {
  const license = db.getById<License>('licenses', licenseId);
  if (!license) {
    return false;
  }

  if (license.status !== 'active') {
    return false;
  }

  const expirationStatus = checkExpiration(licenseId);
  return !expirationStatus.isExpired;
}

/**
 * Invalidate cache for a license key
 */
export function invalidateCache(licenseKey: string): void {
  licenseCache.delete(licenseKey);
}

/**
 * Clear all cache
 */
export function clearCache(): void {
  licenseCache.clear();
}

/**
 * Get cache statistics
 */
export function getCacheStats(): { size: number; entries: string[] } {
  return {
    size: licenseCache.size,
    entries: Array.from(licenseCache.keys()),
  };
}
