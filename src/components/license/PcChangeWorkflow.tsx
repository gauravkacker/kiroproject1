'use client';

import React, { useState, useEffect } from 'react';
import { Copy, Upload, AlertCircle, CheckCircle, Loader } from 'lucide-react';

interface PcChangeGuidance {
  title: string;
  description: string;
  steps: string[];
  adminSteps: string[];
  options: Array<{
    title: string;
    description: string;
    action: 'upload-new-lic' | 'contact-admin';
  }>;
}

interface MachineIdResult {
  success: boolean;
  newMachineId?: string;
  components?: {
    cpuSignature: string;
    diskSerial: string;
    osHash: string;
  };
  timestamp?: string;
  guidance?: PcChangeGuidance;
  error?: string;
}

interface CompleteResult {
  success: boolean;
  message?: string;
  error?: string;
}

export function PcChangeWorkflow() {
  const [step, setStep] = useState<'start' | 'new-machine-id' | 'upload' | 'complete'>('start');
  const [newMachineId, setNewMachineId] = useState<string>('');
  const [oldMachineId, setOldMachineId] = useState<string>('');
  const [guidance, setGuidance] = useState<PcChangeGuidance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [licFile, setLicFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleInitiatePcChange = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/license/pc-change/initiate', {
        method: 'POST',
      });

      const data: MachineIdResult = await response.json();

      if (!data.success) {
        setError(data.error || 'Failed to initiate PC change');
        setLoading(false);
        return;
      }

      setNewMachineId(data.newMachineId || '');
      setGuidance(data.guidance || null);
      setStep('new-machine-id');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate PC change');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyMachineId = () => {
    navigator.clipboard.writeText(newMachineId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.lic')) {
        setError('Please select a valid .LIC file');
        return;
      }
      if (file.size > 10 * 1024) {
        // 10 KB limit
        setError('.LIC file is too large (max 10 KB)');
        return;
      }
      setLicFile(file);
      setError('');
    }
  };

  const handleUploadLicFile = async () => {
    if (!licFile || !newMachineId || !oldMachineId) {
      setError('Missing required information');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('oldMachineId', oldMachineId);
      formData.append('newMachineId', newMachineId);
      formData.append('licFile', licFile);

      const response = await fetch('/api/license/pc-change/complete', {
        method: 'POST',
        body: formData,
      });

      const data: CompleteResult = await response.json();

      if (!data.success) {
        setError(data.error || 'Failed to upload .LIC file');
        setUploading(false);
        return;
      }

      setSuccess('License transferred successfully! Your software is now activated on the new PC.');
      setStep('complete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload .LIC file');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6">Move License to New PC</h2>

      {/* Start Step */}
      {step === 'start' && (
        <div className="space-y-4">
          <p className="text-gray-700">
            This process will help you transfer your license to a new computer. Your remaining
            license days will be preserved.
          </p>
          <button
            onClick={handleInitiatePcChange}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded"
          >
            {loading ? (
              <>
                <Loader className="inline mr-2 animate-spin" size={20} />
                Generating New Machine ID...
              </>
            ) : (
              'Start PC Change Process'
            )}
          </button>
        </div>
      )}

      {/* New Machine ID Step */}
      {step === 'new-machine-id' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-2">Your New Machine ID</h3>
            <div className="bg-white p-4 rounded border border-gray-300 font-mono text-sm break-all">
              {newMachineId}
            </div>
            <button
              onClick={handleCopyMachineId}
              className="mt-3 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
            >
              <Copy size={18} />
              {copied ? 'Copied!' : 'Copy Machine ID'}
            </button>
          </div>

          {guidance && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold mb-2">What to do next:</h4>
                <ol className="list-decimal list-inside space-y-1 text-gray-700">
                  {guidance.steps.slice(0, 5).map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-bold mb-2 flex items-center gap-2">
                  <AlertCircle size={20} className="text-yellow-600" />
                  For Your Admin
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
                  {guidance.adminSteps.slice(0, 4).map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-bold">Old Machine ID (for verification):</label>
            <input
              type="text"
              value={oldMachineId}
              onChange={(e) => setOldMachineId(e.target.value)}
              placeholder="Enter your old Machine ID"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={() => setStep('upload')}
            disabled={!oldMachineId}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded"
          >
            Next: Upload New License File
          </button>
        </div>
      )}

      {/* Upload Step */}
      {step === 'upload' && (
        <div className="space-y-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-bold text-lg mb-2">Upload New License File</h3>
            <p className="text-gray-700 mb-4">
              Your admin has generated a new .LIC file for your new Machine ID. Upload it here to
              activate your license.
            </p>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="mx-auto mb-2 text-gray-400" size={32} />
              <label className="cursor-pointer">
                <span className="text-blue-600 hover:text-blue-700 font-bold">Click to select</span>
                <input
                  type="file"
                  accept=".lic"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
              <p className="text-gray-500 text-sm mt-2">or drag and drop your .LIC file</p>
            </div>

            {licFile && (
              <div className="mt-4 p-3 bg-white border border-green-300 rounded flex items-center gap-2">
                <CheckCircle className="text-green-600" size={20} />
                <span className="text-sm">{licFile.name}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-2">
              <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={20} />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <button
            onClick={handleUploadLicFile}
            disabled={!licFile || uploading}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded"
          >
            {uploading ? (
              <>
                <Loader className="inline mr-2 animate-spin" size={20} />
                Uploading...
              </>
            ) : (
              'Upload and Activate License'
            )}
          </button>

          <button
            onClick={() => setStep('new-machine-id')}
            className="w-full bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded"
          >
            Back
          </button>
        </div>
      )}

      {/* Complete Step */}
      {step === 'complete' && (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <CheckCircle className="mx-auto mb-4 text-green-600" size={48} />
            <h3 className="font-bold text-lg mb-2">License Transfer Complete!</h3>
            <p className="text-gray-700">{success}</p>
          </div>

          <button
            onClick={() => {
              setStep('start');
              setNewMachineId('');
              setOldMachineId('');
              setLicFile(null);
              setSuccess('');
              setError('');
            }}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
