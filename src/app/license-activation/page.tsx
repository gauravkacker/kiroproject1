'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LicenseActivationPage() {
  const router = useRouter();
  const [licenseKey, setLicenseKey] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [computerInfo, setComputerInfo] = useState<{ name: string; ip: string } | null>(null);

  useEffect(() => {
    // Check if license already exists
    const checkExistingLicense = async () => {
      try {
        const response = await fetch('/api/license/check-existing');
        const data = await response.json();
        
        if (data.hasLicense && data.isValid) {
          // License exists and is valid, redirect to login
          router.push('/login');
        }
      } catch (error) {
        console.error('Error checking existing license:', error);
      }
    };

    checkExistingLicense();

    // Get computer info
    fetch('/api/license/computer-info')
      .then((res) => res.json())
      .then((data) => setComputerInfo(data))
      .catch(console.error);
  }, [router]);

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      setError('Please enter a license key');
      return;
    }

    setIsValidating(true);
    setError('');

    try {
      const response = await fetch('/api/license/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: licenseKey.trim().toUpperCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to activate license');
        setIsValidating(false);
        return;
      }

      if (!data.success) {
        setError(data.reason || 'License validation failed');
        setIsValidating(false);
        return;
      }

      // Success! Redirect to login
      router.push('/login');
    } catch (error) {
      console.error('Activation error:', error);
      setError('Failed to connect to server. Please try again.');
      setIsValidating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleActivate();
    }
  };

  const formatLicenseKey = (value: string) => {
    // Remove all non-alphanumeric characters
    const cleaned = value.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    
    // Split into segments of 5 characters
    const segments = [];
    for (let i = 0; i < cleaned.length; i += 5) {
      segments.push(cleaned.substring(i, i + 5));
    }
    
    // Join with hyphens
    return segments.join('-');
  };

  const handleLicenseKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatLicenseKey(e.target.value);
    setLicenseKey(formatted);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Activate Your License</h1>
          <p className="text-gray-600 text-sm">
            Enter your license key to activate the software
          </p>
        </div>

        {computerInfo && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
            <div className="text-xs text-blue-900 space-y-1">
              <div className="flex justify-between">
                <span className="font-medium">Computer:</span>
                <span>{computerInfo.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">IP Address:</span>
                <span>{computerInfo.ip}</span>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              License Key
            </label>
            <Input
              type="text"
              value={licenseKey}
              onChange={handleLicenseKeyChange}
              onKeyPress={handleKeyPress}
              placeholder="CLINIC-XXXXX-XXXXX-XXXXX-XXXXX"
              className="font-mono text-center"
              maxLength={29} // CLINIC-XXXXX-XXXXX-XXXXX-XXXXX = 29 chars
              disabled={isValidating}
            />
            <p className="text-xs text-gray-500 mt-1">
              Enter the license key provided by your vendor
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            className="w-full"
            onClick={handleActivate}
            disabled={isValidating || !licenseKey}
          >
            {isValidating ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Validating...
              </span>
            ) : (
              'Activate License'
            )}
          </Button>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">Need help?</p>
            <p className="text-xs">
              Contact your vendor for support or to purchase a license
            </p>
          </div>
        </div>

        <div className="mt-6 bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-2">License Features:</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>✓ Multiple computer support (LAN)</li>
            <li>✓ Automatic license sharing</li>
            <li>✓ Offline mode support</li>
            <li>✓ Module-based access control</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
