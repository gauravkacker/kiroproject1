'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getCurrentUser, logout } from '@/lib/permissions';

export function Sidebar() {
  const [user, setUser] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<any>(null);
  const [showLicenseDropdown, setShowLicenseDropdown] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
    setMounted(true);
    loadLicenseInfo();
  }, []);

  const loadLicenseInfo = async () => {
    try {
      const response = await fetch('/api/license/usage-stats');
      const data = await response.json();
      setLicenseInfo(data);
    } catch (error) {
      console.error('Error loading license info:', error);
    }
  };

  if (!mounted || !user) return null;

  const handleLogout = () => {
    logout();
  };

  const navItems = [
    { name: 'Dashboard', href: '/', icon: '🏠' },
    { name: 'Patients', href: '/patients', moduleId: 'patients', icon: '👥' },
    { name: 'Appointments', href: '/appointments', moduleId: 'appointments', icon: '📅' },
    { name: 'Queue', href: '/queue', moduleId: 'queue', icon: '📋' },
    { name: 'Doctor Panel', href: '/doctor-panel', moduleId: 'doctor-panel', icon: '🩺' },
    { name: 'Pharmacy', href: '/pharmacy', moduleId: 'pharmacy', icon: '💊' },
    { name: 'Prescriptions', href: '/prescriptions', moduleId: 'prescriptions', icon: '📋' },
    { name: 'Billing', href: '/billing', moduleId: 'billing', icon: '💰' },
    { name: 'Reports', href: '/reports', moduleId: 'reports', icon: '📊' },
    { name: 'Materia Medica', href: '/materia-medica', moduleId: 'materia-medica', icon: '📚' },
    { name: 'Fee Settings', href: '/settings/fees', moduleId: 'settings', icon: '💵' },
    { name: 'Slot Settings', href: '/settings/slots', moduleId: 'settings', icon: '🕐' },
    { name: 'Queue Settings', href: '/settings/queue', moduleId: 'settings', icon: '⚙️' },
    { name: 'Settings', href: '/settings', moduleId: 'settings', icon: '⚙️' },
    ...(process.env.NEXT_PUBLIC_ENABLE_LICENSING === 'true' && user.role === 'doctor'
      ? [{ name: 'Licensing', href: '/admin/software-delivery', moduleId: 'licensing', icon: '🔐' }]
      : []),
    { name: 'Admin', href: '/admin/users', moduleId: 'admin', icon: '👨‍💼' },
  ];

  const visibleItems = user.role === 'doctor' 
    ? navItems 
    : navItems.filter(item => !item.moduleId || user.permissions?.includes(item.moduleId));

  return (
    <div className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-200 flex flex-col shadow-sm transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <h1 className="text-lg font-bold text-gray-900">Clinic PMS</h1>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3">
        <div className="space-y-1">
          {visibleItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 transition-colors group"
              title={collapsed ? item.name : ''}
            >
              <span className="text-xl">{item.icon}</span>
              {!collapsed && <span className="text-sm font-medium">{item.name}</span>}
            </Link>
          ))}
        </div>
      </nav>

      {/* User Profile */}
      <div className="border-t border-gray-200 p-4">
        {!collapsed && user && (
          <>
            <div className="mb-3 px-3 py-2 bg-gray-50 rounded-lg">
              <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{user.role}</p>
            </div>
            
            {/* License Info */}
            {licenseInfo?.isValid && (
              <div className="mb-3 px-3 py-2 bg-blue-50 rounded-lg border border-blue-200">
                <button
                  onClick={() => setShowLicenseDropdown(!showLicenseDropdown)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-blue-900">License Status</p>
                    <p className="text-xs text-blue-700 truncate">
                      {licenseInfo.isLifetime ? 'Lifetime' : `${licenseInfo.daysRemaining} days left`}
                    </p>
                  </div>
                  <svg 
                    className={`w-4 h-4 text-blue-600 transition-transform ${showLicenseDropdown ? 'rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {showLicenseDropdown && (
                  <div className="mt-2 pt-2 border-t border-blue-200 space-y-1">
                    {!licenseInfo.isLifetime && licenseInfo.daysRemaining !== null && (
                      <div className="flex justify-between text-xs">
                        <span className="text-blue-700">Days:</span>
                        <span className="font-medium text-blue-900">{licenseInfo.daysRemaining}</span>
                      </div>
                    )}
                    {licenseInfo.prescriptionsRemaining !== null && (
                      <div className="flex justify-between text-xs">
                        <span className="text-blue-700">Prescriptions:</span>
                        <span className="font-medium text-blue-900">
                          {licenseInfo.prescriptionsRemaining} left
                        </span>
                      </div>
                    )}
                    {licenseInfo.prescriptionsRemaining === null && (
                      <div className="flex justify-between text-xs">
                        <span className="text-blue-700">Prescriptions:</span>
                        <span className="font-medium text-blue-900">Unlimited</span>
                      </div>
                    )}
                    {licenseInfo.patientsRemaining !== null && (
                      <div className="flex justify-between text-xs">
                        <span className="text-blue-700">Patients:</span>
                        <span className="font-medium text-blue-900">
                          {licenseInfo.patientsRemaining} left
                        </span>
                      </div>
                    )}
                    {licenseInfo.patientsRemaining === null && (
                      <div className="flex justify-between text-xs">
                        <span className="text-blue-700">Patients:</span>
                        <span className="font-medium text-blue-900">Unlimited</span>
                      </div>
                    )}
                    <Link 
                      href="/settings/license"
                      className="block text-xs text-blue-600 hover:text-blue-800 font-medium mt-2"
                    >
                      View Details →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-red-50 text-gray-700 hover:text-red-600 transition-colors"
          title={collapsed ? 'Logout' : ''}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {!collapsed && <span className="text-sm font-medium">Logout</span>}
        </button>
      </div>
    </div>
  );
}

