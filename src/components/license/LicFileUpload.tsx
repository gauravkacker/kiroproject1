'use client';

import React, { useState, useRef } from 'react';

interface LicFileUploadProps {
  onFileSelected: (file: Buffer | string) => void;
  onError?: (error: string) => void;
  isLoading?: boolean;
}

export const LicFileUpload: React.FC<LicFileUploadProps> = ({
  onFileSelected,
  onError,
  isLoading = false,
}) => {
  const [uploadMethod, setUploadMethod] = useState<'file' | 'paste'>('file');
  const [pastedContent, setPastedContent] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateLicFile = (file: File): boolean => {
    // Check file extension
    if (!file.name.toLowerCase().endsWith('.lic')) {
      onError?.('Invalid file extension. Please select a .LIC file');
      return false;
    }

    // Check file size (2-5 KB)
    const fileSizeKB = file.size / 1024;
    if (fileSizeKB < 2 || fileSizeKB > 5) {
      onError?.(
        `Invalid file size. Expected 2-5 KB, got ${fileSizeKB.toFixed(2)} KB`
      );
      return false;
    }

    return true;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!validateLicFile(file)) {
      return;
    }

    try {
      setUploadProgress(0);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 100);

      const buffer = await file.arrayBuffer();
      clearInterval(progressInterval);
      setUploadProgress(100);

      onFileSelected(Buffer.from(buffer));

      // Reset after success
      setTimeout(() => {
        setUploadProgress(0);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 1000);
    } catch (error) {
      onError?.(
        error instanceof Error ? error.message : 'Failed to read file'
      );
      setUploadProgress(0);
    }
  };

  const handlePaste = () => {
    if (!pastedContent.trim()) {
      onError?.('Please paste the license file content');
      return;
    }

    try {
      // Try to decode as base64
      const buffer = Buffer.from(pastedContent.trim(), 'base64');

      // Validate size
      const fileSizeKB = buffer.length / 1024;
      if (fileSizeKB < 2 || fileSizeKB > 5) {
        onError?.(
          `Invalid file size. Expected 2-5 KB, got ${fileSizeKB.toFixed(2)} KB`
        );
        return;
      }

      onFileSelected(pastedContent.trim());
      setPastedContent('');
    } catch (error) {
      onError?.(
        'Invalid license file content. Please ensure it is properly formatted'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Method Selector */}
      <div className="flex gap-4 border-b border-gray-200">
        <button
          onClick={() => setUploadMethod('file')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            uploadMethod === 'file'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Upload File
        </button>
        <button
          onClick={() => setUploadMethod('paste')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            uploadMethod === 'paste'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Paste Content
        </button>
      </div>

      {/* File Upload Method */}
      {uploadMethod === 'file' && (
        <div className="space-y-3">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".lic"
              onChange={handleFileSelect}
              disabled={isLoading}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="text-blue-500 hover:text-blue-600 font-medium disabled:opacity-50"
            >
              Click to select .LIC file
            </button>
            <p className="text-sm text-gray-500 mt-2">
              or drag and drop your license file here
            </p>
            <p className="text-xs text-gray-400 mt-1">
              File size should be 2-5 KB
            </p>
          </div>

          {/* Upload Progress */}
          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="space-y-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 text-center">
                Uploading... {uploadProgress}%
              </p>
            </div>
          )}

          {uploadProgress === 100 && (
            <div className="bg-green-50 border border-green-200 rounded p-3 text-center">
              <p className="text-sm text-green-800">✓ License file uploaded successfully</p>
            </div>
          )}
        </div>
      )}

      {/* Paste Method */}
      {uploadMethod === 'paste' && (
        <div className="space-y-3">
          <textarea
            value={pastedContent}
            onChange={(e) => setPastedContent(e.target.value)}
            placeholder="Paste your base64-encoded license file content here..."
            disabled={isLoading}
            className="w-full h-32 p-3 border border-gray-300 rounded-lg font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          <button
            onClick={handlePaste}
            disabled={isLoading || !pastedContent.trim()}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Processing...' : 'Validate & Upload'}
          </button>
          <p className="text-xs text-gray-500">
            Paste the base64-encoded content of your .LIC file
          </p>
        </div>
      )}

      {/* Help Text */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="font-medium text-gray-900 mb-2">Where to get your license file?</h3>
        <p className="text-sm text-gray-600">
          Your administrator will generate a .LIC file based on your Machine ID and send it to you.
          You can then upload it here to activate your license.
        </p>
      </div>
    </div>
  );
};
