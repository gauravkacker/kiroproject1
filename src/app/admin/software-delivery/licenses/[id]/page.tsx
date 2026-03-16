'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface License {
  id: string;
  customerId: string;
  licenseKey: string;
  status: 'active' | 'inactive' | 'expired';
  validityDays: number;
  maxPrescriptions: number;
  maxConcurrentComputers?: number;
  modules: string[];
  activatedAt: string;
  expiresAt: string;
}

function LicenseDetailPage() {
  const params = useParams();
  const licenseId = params.id as string;
  const [license, setLicense] = useState<License | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLicense = async () => {
      try {
        const res = await fetch(`/api/admin/licenses/${licenseId}`);
        const data = await res.json();
        console.log('License API Response:', data);
        if (res.ok) {
          setLicense(data.license);
        } else {
          console.error('License not found:', data.error);
        }
      } catch (error) {
        console.error('Failed to fetch license:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLicense();
  }, [licenseId]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  if (loading) return <div className="min-h-screen bg-gray-50 p-8 text-center">Loading...</div>;
  if (!license) return <div className="min-h-screen bg-gray-50 p-8 text-center">License not found</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/admin/software-delivery/licenses">
          <button className="text-blue-600 hover:text-blue-800 mb-4">← Back to Licenses</button>
        </Link>

        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">License Details</h1>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">License Key</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={license.licenseKey}
                  readOnly
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                />
                <button
                  onClick={() => copyToClipboard(license.licenseKey)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    license.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : license.status === 'inactive'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {license.status}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Validity Days</label>
                <p className="text-gray-900">{license.validityDays} days</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Activated</label>
                <p className="text-gray-900">{new Date(license.activatedAt).toLocaleDateString()}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Expires</label>
                <p className="text-gray-900">{new Date(license.expiresAt).toLocaleDateString()}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Max Prescriptions</label>
              <p className="text-gray-900">{license.maxPrescriptions === -1 ? 'Unlimited' : license.maxPrescriptions}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Max Concurrent Computers</label>
              <p className="text-gray-900">{license.maxConcurrentComputers || 5} computers on LAN</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Modules</label>
              <div className="flex flex-wrap gap-2">
                {license.modules?.length > 0 ? (
                  license.modules.map((mod) => (
                    <span key={mod} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                      {mod}
                    </span>
                  ))
                ) : (
                  <span className="text-gray-500">No modules</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LicenseDetailPage;
