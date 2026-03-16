'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { 
  downloadBackup, 
  getSyncStatus, 
  getDataSize, 
  getRecentBackups,
  clearOldBackups,
  importFromJSON 
} from '@/lib/db/file-sync';
import { dropboxSync } from '@/lib/db/dropbox-sync';
import type { SyncMetadata } from '@/lib/db/file-sync';
import type { DropboxSyncStatus } from '@/lib/db/dropbox-sync';

export default function BackupSettings() {
  const [syncStatus, setSyncStatus] = useState<SyncMetadata | null>(null);
  const [dataSize, setDataSize] = useState<{ raw: string; estimated: string } | null>(null);
  const [recentBackups, setRecentBackups] = useState<any[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [autoBackupInterval, setAutoBackupInterval] = useState(5);
  const [isAutoBackupEnabled, setIsAutoBackupEnabled] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [customUnit, setCustomUnit] = useState<'minutes' | 'hours'>('minutes');
  const [backupDestination, setBackupDestination] = useState<'local' | 'cloud' | 'both'>('local');
  const [localFolderLabel, setLocalFolderLabel] = useState('clinic-backups');
  const [cloudStorageUrl, setCloudStorageUrl] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [dropboxStatus, setDropboxStatus] = useState<DropboxSyncStatus | null>(null);
  const [isDropboxConnected, setIsDropboxConnected] = useState(false);
  const [isDropboxSyncing, setIsDropboxSyncing] = useState(false);

  useEffect(() => {
    // Load sync status and data size
    const status = getSyncStatus();
    setSyncStatus(status);
    
    const size = getDataSize();
    setDataSize(size);
    
    const backups = getRecentBackups();
    setRecentBackups(backups);
    
    // Load auto-backup settings from localStorage
    const savedInterval = localStorage.getItem('autoBackupInterval');
    const savedEnabled = localStorage.getItem('autoBackupEnabled');
    if (savedInterval) setAutoBackupInterval(parseInt(savedInterval));
    if (savedEnabled) setIsAutoBackupEnabled(JSON.parse(savedEnabled));
    const savedDest = localStorage.getItem('autoBackupDestination') as 'local' | 'cloud' | 'both' | null;
    const savedFolder = localStorage.getItem('autoBackupLocalFolder');
    const savedCloud = localStorage.getItem('autoBackupCloudUrl');
    if (savedDest) setBackupDestination(savedDest);
    if (savedFolder) setLocalFolderLabel(savedFolder);
    if (savedCloud) setCloudStorageUrl(savedCloud);

    // Check Dropbox connection
    if (dropboxSync.loadConfig()) {
      setIsDropboxConnected(true);
      setDropboxStatus(dropboxSync.getStatus());
    }

    // Handle OAuth callback
    const params = new URLSearchParams(window.location.search);
    const dropboxToken = params.get('dropboxToken');
    if (dropboxToken) {
      handleDropboxTokenReceived(dropboxToken);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleDownloadBackup = async () => {
    setIsDownloading(true);
    try {
      downloadBackup();
      // Refresh backups list
      const backups = getRecentBackups();
      setRecentBackups(backups);
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const handleImportBackup = async () => {
    if (!uploadedFile) return;
    
    try {
      const content = await uploadedFile.text();
      const result = importFromJSON(content);
      
      if (result.success) {
        setImportStatus({ type: 'success', message: `Imported ${result.imported} records successfully` });
        setUploadedFile(null);
        // Refresh status
        const status = getSyncStatus();
        setSyncStatus(status);
      } else {
        setImportStatus({ type: 'error', message: result.message });
      }
    } catch (error) {
      setImportStatus({ type: 'error', message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  // Auto-backup timer
  useEffect(() => {
    if (!isAutoBackupEnabled) return;
    const ms = autoBackupInterval * 60 * 1000;
    const timer = setInterval(() => {
      if (backupDestination === 'local' || backupDestination === 'both') {
        downloadBackup();
        const backups = getRecentBackups();
        setRecentBackups(backups);
      }
      if ((backupDestination === 'cloud' || backupDestination === 'both') && cloudStorageUrl) {
        window.open(cloudStorageUrl, '_blank');
      }
    }, ms);
    return () => clearInterval(timer);
  }, [isAutoBackupEnabled, autoBackupInterval, backupDestination, cloudStorageUrl]);

  const handleApplyCustomInterval = () => {
    const num = parseInt(customValue);
    if (!num || num < 1) return;
    const mins = customUnit === 'hours' ? num * 60 : num;
    setAutoBackupInterval(mins);
    setCustomValue('');
  };

  const handleSaveAutoBackup = () => {
    localStorage.setItem('autoBackupInterval', String(autoBackupInterval));
    localStorage.setItem('autoBackupEnabled', JSON.stringify(isAutoBackupEnabled));
    localStorage.setItem('autoBackupDestination', backupDestination);
    localStorage.setItem('autoBackupLocalFolder', localFolderLabel);
    localStorage.setItem('autoBackupCloudUrl', cloudStorageUrl);
    setImportStatus({ type: 'success', message: 'Auto-backup settings saved' });
  };

  const handleClearOldBackups = () => {
    if (confirm('Clear backups older than 30 days?')) {
      const deleted = clearOldBackups(30);
      const backups = getRecentBackups();
      setRecentBackups(backups);
      setImportStatus({ type: 'success', message: `Deleted ${deleted} old backups` });
    }
  };

  const handleDropboxConnect = () => {
    window.location.href = '/api/dropbox/auth?action=start';
  };

  const handleDropboxTokenReceived = async (token: string) => {
    try {
      await dropboxSync.initialize(token, autoBackupInterval);
      setIsDropboxConnected(true);
      setImportStatus({ type: 'success', message: 'Dropbox connected successfully!' });
      
      // Start auto-sync
      dropboxSync.startAutoSync();
    } catch (error) {
      setImportStatus({ 
        type: 'error', 
        message: `Failed to connect Dropbox: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
    }
  };

  const handleDropboxSync = async () => {
    setIsDropboxSyncing(true);
    try {
      await dropboxSync.uploadToDropbox();
      setDropboxStatus(dropboxSync.getStatus());
      setImportStatus({ type: 'success', message: 'Data synced to Dropbox successfully!' });
    } catch (error) {
      setImportStatus({ 
        type: 'error', 
        message: `Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
    } finally {
      setIsDropboxSyncing(false);
    }
  };

  const handleDropboxDisconnect = () => {
    if (confirm('Disconnect Dropbox? Auto-sync will stop.')) {
      dropboxSync.disable();
      setIsDropboxConnected(false);
      setDropboxStatus(null);
      setImportStatus({ type: 'success', message: 'Dropbox disconnected' });
    }
  };

  const intervalOptions = [
    { label: '5 minutes', value: 5 },
    { label: '15 minutes', value: 15 },
    { label: '30 minutes', value: 30 },
    { label: '1 hour', value: 60 },
    { label: '2 hours', value: 120 },
    { label: '6 hours', value: 360 },
    { label: '12 hours', value: 720 },
    { label: '24 hours', value: 1440 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Data Backup & Recovery</h1>
        <p className="text-gray-600 mt-2">Manage your clinic data backups and restore from previous versions</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-600">Last Backup</p>
            <p className="text-lg font-semibold mt-1">
              {syncStatus?.lastSync ? new Date(syncStatus.lastSync).toLocaleString() : 'Never'}
            </p>
          </div>
        </Card>
        
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-600">Data Size</p>
            <p className="text-lg font-semibold mt-1">{dataSize?.raw || 'Loading...'}</p>
            <p className="text-xs text-gray-500 mt-1">{dataSize?.estimated}</p>
          </div>
        </Card>
        
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-600">Total Records</p>
            <p className="text-lg font-semibold mt-1">
              {syncStatus ? (
                syncStatus.totalPatients + syncStatus.totalPrescriptions + syncStatus.totalAppointments
              ) : 'Loading...'}
            </p>
          </div>
        </Card>
      </div>

      {/* Download Backup */}
      <Card>
        <CardHeader title="Download Backup" subtitle="Export all data to your computer" />
        <div className="p-4 border-t">
          <p className="text-sm text-gray-600 mb-4">
            Download a complete backup of all your clinic data. This file can be saved to your computer or cloud storage.
          </p>
          <Button 
            onClick={handleDownloadBackup}
            disabled={isDownloading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isDownloading ? 'Downloading...' : '⬇️ Download Backup'}
          </Button>
        </div>
      </Card>

      {/* Auto Backup Settings */}
      <Card>
        <CardHeader title="Auto Backup" subtitle="Automatically backup data at regular intervals" />
        <div className="p-4 border-t space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">Enable Auto Backup</p>
              <p className="text-xs text-gray-500 mt-0.5">Automatically download a backup file at the selected interval</p>
            </div>
            <button
              onClick={() => setIsAutoBackupEnabled(!isAutoBackupEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                isAutoBackupEnabled ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isAutoBackupEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className={isAutoBackupEnabled ? '' : 'opacity-50 pointer-events-none'}>
            <label className="block text-sm font-medium text-gray-700 mb-2">Backup Interval</label>
            <select
              value={intervalOptions.find(o => o.value === autoBackupInterval) ? autoBackupInterval : ''}
              onChange={(e) => e.target.value && setAutoBackupInterval(Number(e.target.value))}
              className="w-48 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {!intervalOptions.find(o => o.value === autoBackupInterval) && (
                <option value="" disabled>Custom ({autoBackupInterval >= 60 ? `${autoBackupInterval / 60}h` : `${autoBackupInterval}m`})</option>
              )}
              {intervalOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className={isAutoBackupEnabled ? '' : 'opacity-50 pointer-events-none'}>
            <label className="block text-sm font-medium text-gray-700 mb-2">Custom Interval</label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                min={1}
                value={customValue}
                onChange={(e) => setCustomValue(e.target.value)}
                placeholder="e.g. 45"
                className="w-28 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as 'minutes' | 'hours')}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
              </select>
              <Button
                onClick={handleApplyCustomInterval}
                disabled={!customValue || parseInt(customValue) < 1}
                className="bg-gray-700 hover:bg-gray-800 text-sm"
              >
                Apply
              </Button>
              {autoBackupInterval && !intervalOptions.find(o => o.value === autoBackupInterval) && (
                <span className="text-xs text-blue-600 font-medium">
                  Custom: {autoBackupInterval >= 60 ? `${autoBackupInterval / 60}h` : `${autoBackupInterval}m`} active
                </span>
              )}
            </div>
          </div>

          {isAutoBackupEnabled && (
            <p className="text-xs text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
              Auto backup is active — interval: {
                intervalOptions.find(o => o.value === autoBackupInterval)?.label
                ?? (autoBackupInterval >= 60 ? `${autoBackupInterval / 60} hour(s)` : `${autoBackupInterval} minute(s)`)
              }
            </p>
          )}

          {/* Backup Destination */}
          <div className={isAutoBackupEnabled ? 'space-y-4 pt-2 border-t' : 'opacity-50 pointer-events-none space-y-4 pt-2 border-t'}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Backup Destination</label>
              <div className="flex gap-2">
                {(['local', 'cloud', 'both'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setBackupDestination(opt)}
                    className={`px-4 py-2 rounded-lg text-sm border capitalize transition-colors ${
                      backupDestination === opt
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {opt === 'local' ? '💾 Local Only' : opt === 'cloud' ? '☁️ Cloud Only' : '💾 + ☁️ Both'}
                  </button>
                ))}
              </div>
            </div>

            {(backupDestination === 'local' || backupDestination === 'both') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Local Folder Label</label>
                <p className="text-xs text-gray-500 mb-2">
                  Browsers save to your Downloads folder — this label is appended to the filename for easy sorting.
                </p>
                <input
                  type="text"
                  value={localFolderLabel}
                  onChange={(e) => setLocalFolderLabel(e.target.value)}
                  placeholder="e.g. clinic-backups"
                  className="w-72 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {(backupDestination === 'cloud' || backupDestination === 'both') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cloud Storage URL</label>
                <p className="text-xs text-gray-500 mb-2">
                  Paste your Dropbox, Google Drive, or OneDrive upload link. The backup file will be downloaded and this URL will open so you can upload it.
                </p>
                <input
                  type="url"
                  value={cloudStorageUrl}
                  onChange={(e) => setCloudStorageUrl(e.target.value)}
                  placeholder="https://www.dropbox.com/upload or drive.google.com/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {cloudStorageUrl && (
                  <a
                    href={cloudStorageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 text-xs text-blue-600 hover:underline"
                  >
                    Test link ↗
                  </a>
                )}
              </div>
            )}
          </div>

          <Button onClick={handleSaveAutoBackup} className="bg-blue-600 hover:bg-blue-700">
            Save Auto Backup Settings
          </Button>
        </div>
      </Card>

      {/* Import Backup */}
      <Card>
        <CardHeader title="Restore from Backup" subtitle="Import data from a previous backup file" />
        <div className="p-4 border-t space-y-4">
          <p className="text-sm text-gray-600">
            Select a backup file to restore. This will import all records from the backup.
          </p>
          <div className="flex gap-2">
            <input 
              type="file" 
              accept=".json"
              onChange={handleFileUpload}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <Button 
              onClick={handleImportBackup}
              disabled={!uploadedFile}
              className="bg-green-600 hover:bg-green-700"
            >
              Import
            </Button>
          </div>
          {importStatus && (
            <div className={`p-3 rounded-lg text-sm ${
              importStatus.type === 'success' 
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {importStatus.message}
            </div>
          )}
        </div>
      </Card>

      {/* Dropbox Sync */}
      <Card>
        <CardHeader title="Dropbox Sync" subtitle="Sync data to Dropbox as source of truth" />
        <div className="p-4 border-t space-y-4">
          {!isDropboxConnected ? (
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Connect your Dropbox account to automatically sync clinic data. Your data will be stored in Dropbox and synced across all computers on your WiFi network.
              </p>
              <Button 
                onClick={handleDropboxConnect}
                className="bg-blue-600 hover:bg-blue-700"
              >
                🔗 Connect Dropbox
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <p className="text-sm font-medium text-green-900">✅ Dropbox Connected</p>
                  {dropboxStatus?.lastSync && (
                    <p className="text-xs text-green-700 mt-1">
                      Last sync: {new Date(dropboxStatus.lastSync).toLocaleString()}
                    </p>
                  )}
                </div>
                <Button 
                  variant="secondary"
                  size="sm"
                  onClick={handleDropboxDisconnect}
                >
                  Disconnect
                </Button>
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={handleDropboxSync}
                  disabled={isDropboxSyncing}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isDropboxSyncing ? '⏳ Syncing...' : '☁️ Sync Now'}
                </Button>
                <Button 
                  onClick={() => dropboxSync.downloadFromDropbox()}
                  className="bg-gray-600 hover:bg-gray-700"
                >
                  ⬇️ Download Latest
                </Button>
              </div>

              {dropboxStatus?.error && (
                <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-lg text-sm">
                  {dropboxStatus.error}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Sync Interval</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    min={1}
                    value={autoBackupInterval}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (val > 0) {
                        setAutoBackupInterval(val);
                        dropboxSync.updateSyncInterval(val);
                      }
                    }}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-600">minutes</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Recent Backups */}
      <Card>
        <CardHeader 
          title="Recent Backups" 
          subtitle="Backups stored in browser"
          action={
            <Button 
              variant="secondary"
              size="sm"
              onClick={handleClearOldBackups}
            >
              Clear Old
            </Button>
          }
        />
        <div className="p-4 border-t">
          {recentBackups.length > 0 ? (
            <div className="space-y-2">
              {recentBackups.map((backup, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(backup.timestamp).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {backup.metadata.totalPatients} patients • {backup.metadata.totalPrescriptions} prescriptions
                    </p>
                  </div>
                  <Badge variant="success" size="sm">Stored</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-4">No backups yet</p>
          )}
        </div>
      </Card>
    </div>
  );
}
