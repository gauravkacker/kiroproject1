# Software Delivery & Licensing Module - Design

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Admin Panel                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Software Delivery & Licensing Module            │   │
│  │  ├─ Customer Management                          │   │
│  │  ├─ License Management                           │   │
│  │  ├─ Purchase Plans                               │   │
│  │  ├─ Deployment Package Generator                 │   │
│  │  └─ Usage Dashboard                              │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│              License Validation Engine                  │
│  ├─ License Key Validator                              │
│  ├─ Module Access Controller                           │
│  ├─ Session Manager (Concurrent Computer Tracking)     │
│  ├─ Usage Tracker                                      │
│  └─ Expiration Manager                                 │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│                   Database Layer                        │
│  ├─ Customers Table                                    │
│  ├─ Licenses Table (with maxConcurrentComputers)       │
│  ├─ Active Computer Sessions Table                     │
│  ├─ License Usage Table                                │
│  ├─ Purchase Plans Table                               │
│  └─ License Audit Log Table                            │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│           Distributed License Architecture              │
│                                                         │
│  Computer 1 (192.168.1.10) ←─┐                        │
│  ├─ License Key: CLINIC-XXX   │                        │
│  ├─ Heartbeat: Every 30s      │                        │
│  └─ Session Active            │                        │
│                               │                        │
│  Computer 2 (192.168.1.11) ←─┼─→ Shared License       │
│  ├─ License Key: CLINIC-XXX   │   (Max 5 computers)    │
│  ├─ Heartbeat: Every 30s      │                        │
│  └─ Session Active            │                        │
│                               │                        │
│  Computer 3 (192.168.1.12) ←─┘                        │
│  ├─ License Key: CLINIC-XXX                            │
│  ├─ Heartbeat: Every 30s                               │
│  └─ Session Active                                     │
└─────────────────────────────────────────────────────────┘
```

## Component Structure

### 1. Admin Module Pages

#### `/admin/software-delivery`
Main dashboard showing:
- Customer list with search/filter
- License overview
- Quick actions (create customer, generate license, etc.)
- Usage statistics

#### `/admin/software-delivery/customers`
Customer management:
- Create new customer
- Edit customer details
- View customer licenses
- Manage purchase plan
- View usage history

#### `/admin/software-delivery/licenses`
License management:
- View all licenses
- Generate new license
- Revoke/disable license
- View license details
- Track usage

#### `/admin/software-delivery/plans`
Purchase plan management:
- Create/edit plans
- Set pricing and limits
- Assign modules
- View plan usage

#### `/admin/software-delivery/packages`
Deployment package generation:
- Select customer
- Choose package type (PM2/EXE/Portable)
- Select modules
- Generate and download

#### `/admin/software-delivery/reports`
Analytics and reporting:
- Revenue by plan
- License distribution
- Expiration alerts
- Usage trends

### 2. License Validation Engine

#### `src/lib/license-validator.ts`
Core validation logic:
```typescript
- validateLicense(key: string): Promise<LicenseData>
- checkModuleAccess(licenseId: string, module: string): boolean
- trackUsage(licenseId: string, action: string): void
- checkExpiration(licenseId: string): ExpirationStatus
- isLicenseValid(licenseId: string): boolean
```

#### `src/lib/license-key-generator.ts`
License key generation:
```typescript
- generateKey(customerId: string, planId: string): string
- validateKeyFormat(key: string): boolean
- decodeKey(key: string): KeyData
- encodeKey(data: KeyData): string
```

### 3. Database Schema

#### Customers Table
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  clinic_name VARCHAR(255),
  address TEXT,
  purchase_plan_id UUID FOREIGN KEY,
  status ENUM('active', 'inactive', 'expired'),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### Licenses Table
```sql
CREATE TABLE licenses (
  id UUID PRIMARY KEY,
  customer_id UUID FOREIGN KEY,
  license_key VARCHAR(36) UNIQUE NOT NULL,
  validity_type ENUM('time', 'usage', 'hybrid'),
  validity_days INTEGER,
  max_prescriptions INTEGER,
  modules JSON,
  activated_at TIMESTAMP,
  expires_at TIMESTAMP,
  status ENUM('active', 'inactive', 'expired'),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### License Usage Table
```sql
CREATE TABLE license_usage (
  id UUID PRIMARY KEY,
  license_id UUID FOREIGN KEY,
  prescriptions_used INTEGER DEFAULT 0,
  days_used INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### Purchase Plans Table
```sql
CREATE TABLE purchase_plans (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2),
  validity_days INTEGER,
  max_prescriptions INTEGER,
  modules JSON,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### 4. API Endpoints

#### License Validation
```
POST /api/license/validate
- Input: { licenseKey: string }
- Output: { valid: boolean, customer: {}, modules: [], expiresAt: date }

POST /api/license/check-module
- Input: { licenseKey: string, module: string }
- Output: { allowed: boolean, reason?: string }

POST /api/license/track-usage
- Input: { licenseKey: string, action: string }
- Output: { success: boolean }
```

#### Customer Management
```
GET /api/admin/customers
- Output: { customers: [], total: number }

POST /api/admin/customers
- Input: { name, email, phone, clinicName, address, planId }
- Output: { customer: {}, licenseKey: string }

PUT /api/admin/customers/:id
- Input: { name, email, phone, clinicName, address, planId }
- Output: { customer: {} }

DELETE /api/admin/customers/:id
- Output: { success: boolean }
```

#### License Management
```
GET /api/admin/licenses
- Output: { licenses: [], total: number }

POST /api/admin/licenses/generate
- Input: { customerId: string, planId: string }
- Output: { license: {}, licenseKey: string }

PUT /api/admin/licenses/:id
- Input: { status: string, modules: [] }
- Output: { license: {} }

DELETE /api/admin/licenses/:id
- Output: { success: boolean }
```

#### Package Generation
```
POST /api/admin/packages/generate
- Input: { customerId: string, packageType: string, modules: [] }
- Output: { packageUrl: string, instructions: string }
```

### 5. Frontend Components

#### CustomerForm
- Input fields for customer details
- Plan selection dropdown
- Submit button
- Validation

#### LicenseKeyDisplay
- Show generated license key
- Copy to clipboard button
- QR code for easy sharing
- Download as text file

#### ModuleSelector
- Checkbox list of modules
- Select all/none buttons
- Module descriptions
- Pricing impact

#### UsageDashboard
- License usage chart
- Expiration timeline
- Top customers
- Revenue metrics

#### PackageBuilder
- Customer selection
- Package type selection
- Module selection
- Download button

## License Key Format

### Structure
```
CLINIC-XXXXX-XXXXX-XXXXX-XXXXX
```

### Encoding
```
Segment 1: "CLINIC" (prefix)
Segment 2: Customer ID (5 chars, base32)
Segment 3: Plan Type (5 chars, base32)
Segment 4: Validity Type (5 chars, base32)
Segment 5: Checksum (5 chars, base32)
```

### Example
```
CLINIC-A1B2C-D3E4F-G5H6I-J7K8L
```

## License Validation Flow

```
1. User starts application
   ↓
2. Check if license key exists locally
   ↓
3. If exists, validate against server
   ↓
4. If valid, check expiration
   ↓
5. If not expired, load allowed modules
   ↓
6. If expired, show renewal option
   ↓
7. Track usage on each action
```

## Module Access Control

### Implementation
```typescript
// In middleware/auth
const checkModuleAccess = async (req, res, next) => {
  const user = req.user;
  const module = req.path.split('/')[1];
  
  const license = await getLicense(user.licenseId);
  
  if (!license.modules.includes(module)) {
    return res.status(403).json({ 
      error: 'Module not available in your plan',
      upgrade: true 
    });
  }
  
  next();
};
```

### UI Changes
```typescript
// In sidebar/navigation
const isModuleAvailable = (module) => {
  return license.modules.includes(module);
};

// Show/hide menu items
{isModuleAvailable('appointments') && (
  <NavItem href="/appointments">Appointments</NavItem>
)}

// Show upgrade prompt
{!isModuleAvailable('materia-medica') && (
  <UpgradePrompt module="Materia Medica" />
)}
```

## Deployment Package Generation

### PM2 Bundle
- Include Node.js runtime
- Include all source code
- Embed license key in config
- Include PM2 startup script
- Size: ~200MB

### EXE Installer
- Use NSIS or Inno Setup
- Include Node.js runtime
- Create Windows shortcuts
- Auto-start on boot
- Size: ~300MB

### Portable
- Single executable file
- No installation needed
- Embed license key
- Size: ~250MB

## Security Considerations

### License Key Security
- Generate using crypto.randomBytes()
- Store hashed in database
- Validate checksum on every use
- Rate limit validation attempts

### Module Access Control
- Validate on server-side
- Don't trust client-side checks
- Log all access attempts
- Audit trail for changes

### Data Protection
- Encrypt sensitive customer data
- Use HTTPS for all API calls
- Implement CORS properly
- Rate limit API endpoints

## Performance Optimization

### Caching
- Cache license data for 1 hour
- Cache module access for 30 minutes
- Invalidate on license changes
- Use Redis for distributed cache

### Database Queries
- Index on license_key
- Index on customer_id
- Index on expires_at
- Optimize joins

### API Response
- Paginate customer/license lists
- Use lazy loading for large datasets
- Compress responses
- Implement request batching

## Testing Strategy

### Unit Tests
- License key generation
- License validation logic
- Module access checks
- Usage tracking

### Integration Tests
- Customer creation flow
- License generation flow
- Module access flow
- Package generation flow

### E2E Tests
- Complete customer lifecycle
- License activation
- Module access
- Usage tracking
- Expiration handling

## Deployment Considerations

### Database Migration
- Create new tables
- Add indexes
- Seed default plans
- Migrate existing users

### Configuration
- Add license validation endpoints
- Configure cache settings
- Set rate limits
- Configure email notifications

### Monitoring
- Track license validation performance
- Monitor API response times
- Alert on license expirations
- Track usage patterns
