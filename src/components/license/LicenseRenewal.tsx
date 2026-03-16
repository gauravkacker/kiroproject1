'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, RefreshCw, CheckCircle, AlertCircle, Calendar, Clock } from 'lucide-react';

interface LicenseRenewalProps {
  machineId: string;
  onRenewalComplete?: () => void;
}

interface RenewalInfo {
  licenseKey: string;
  machineId: string;
  currentExpiresAt: string;
  remainingDays: number;
  modules: string[];
  customerId: string;
}

export default function LicenseRenewal({ machineId, onRenewalComplete }: LicenseRenewalProps) {
  const [renewalInfo, setRenewalInfo] = useState<RenewalInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fetch renewal information
  useEffect(() => {
    fetchRenewalInfo();
  }, [machineId]);

  const fetchRenewalInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/license/renewal/info?machineId=${machineId}`);
      const data = await response.json();

      if (!data.success) {
        setError(data.message || 'Failed to load renewal information');
        return;
      }

      setRenewalInfo(data.info);
    } catch (err) {
      setError('Failed to load renewal information');
      console.error('Error fetching renewal info:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file extension
      if (!file.name.endsWith('.lic')) {
        setError('Please select a .LIC file');
        return;
      }

      // Validate file size (2-5 KB)
      if (file.size < 2000 || file.size > 10000) {
        setError('Invalid .LIC file size (expected 2-10 KB)');
        return;
      }

      setSelectedFile(file);
      setError(null);
    }
  };

  const handleUploadRenewal = async () => {
    if (!selectedFile) {
      setError('Please select a .LIC file');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccess(null);

      // Read file as base64
      const fileBuffer = await selectedFile.arrayBuffer();
      const licFileBase64 = Buffer.from(fileBuffer).toString('base64');

      // Apply renewal
      const response = await fetch('/api/license/renewal/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          machineId,
          licFileBase64,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.message || 'Failed to apply renewal');
        return;
      }

      setSuccess('License renewed successfully!');
      setSelectedFile(null);

      // Refresh renewal info
      await fetchRenewalInfo();

      // Notify parent component
      if (onRenewalComplete) {
        onRenewalComplete();
      }
    } catch (err) {
      setError('Failed to apply renewal');
      console.error('Error applying renewal:', err);
    } finally {
      setUploading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getExpiryStatus = (remainingDays: number) => {
    if (remainingDays <= 0) {
      return { color: 'text-red-600', label: 'Expired', icon: AlertCircle };
    } else if (remainingDays <= 30) {
      return { color: 'text-orange-600', label: 'Expiring Soon', icon: AlertCircle };
    } else {
      return { color: 'text-green-600', label: 'Active', icon: CheckCircle };
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>License Renewal</CardTitle>
          <CardDescription>Loading renewal information...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!renewalInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>License Renewal</CardTitle>
          <CardDescription>No active license found</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No active license found for this machine. Please activate a license first.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const expiryStatus = getExpiryStatus(renewalInfo.remainingDays);
  const StatusIcon = expiryStatus.icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>License Renewal</CardTitle>
        <CardDescription>Renew your license to extend access</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current License Status */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Current License Status</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-gray-500">License Key</Label>
              <p className="text-sm font-mono">{renewalInfo.licenseKey}</p>
            </div>
            
            <div className="space-y-1">
              <Label className="text-xs text-gray-500">Status</Label>
              <div className="flex items-center gap-2">
                <StatusIcon className={`h-4 w-4 ${expiryStatus.color}`} />
                <span className={`text-sm font-medium ${expiryStatus.color}`}>
                  {expiryStatus.label}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-gray-500 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Expiration Date
              </Label>
              <p className="text-sm">{formatDate(renewalInfo.currentExpiresAt)}</p>
            </div>
            
            <div className="space-y-1">
              <Label className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Remaining Days
              </Label>
              <p className={`text-sm font-medium ${expiryStatus.color}`}>
                {renewalInfo.remainingDays} {renewalInfo.remainingDays === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-gray-500">Active Modules</Label>
            <div className="flex flex-wrap gap-2">
              {renewalInfo.modules.map((module) => (
                <span
                  key={module}
                  className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded"
                >
                  {module}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Renewal Instructions */}
        <div className="space-y-2 p-4 bg-blue-50 rounded-lg">
          <h3 className="text-sm font-medium text-blue-900">How to Renew</h3>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Contact your clinic admin to request a renewal</li>
            <li>Provide your Machine ID: <code className="font-mono text-xs">{machineId}</code></li>
            <li>Admin will generate a renewal .LIC file</li>
            <li>Upload the renewal .LIC file below</li>
            <li>Your remaining days will be preserved and added to the renewal period</li>
          </ol>
        </div>

        {/* Upload Renewal .LIC File */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Upload Renewal .LIC File</h3>
          
          <div className="space-y-2">
            <Label htmlFor="lic-file">Select .LIC File</Label>
            <Input
              id="lic-file"
              type="file"
              accept=".lic"
              onChange={handleFileSelect}
              disabled={uploading}
            />
            {selectedFile && (
              <p className="text-xs text-gray-500">
                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>

          <Button
            onClick={handleUploadRenewal}
            disabled={!selectedFile || uploading}
            className="w-full"
          >
            {uploading ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Applying Renewal...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Apply Renewal
              </>
            )}
          </Button>
        </div>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Success Message */}
        {success && (
          <Alert className="bg-green-50 text-green-900 border-green-200">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
