"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { settingsDb } from "@/lib/db/database";

type ClinicInfo = {
  name?: string;
  tagline?: string;
  doctorName?: string;
  qualification?: string;
  speciality?: string;
  phone?: string;
  email?: string;
  address?: string;
};

export default function ClinicSettingsPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [info, setInfo] = useState<ClinicInfo>({
    name: "",
    tagline: "",
    doctorName: "",
    qualification: "",
    speciality: "",
    phone: "",
    email: "",
    address: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = (settingsDb.getById("clinic-info") as { value?: ClinicInfo } | undefined)?.value;
    if (existing) setInfo(existing);
  }, []);

  const handleSave = () => {
    settingsDb.upsert("clinic-info", { id: "clinic-info", key: "clinic-info", category: "system", value: info });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? "ml-16" : "ml-64"}`}>
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Clinic Information</h1>
          <p className="text-sm text-gray-500">Manage your clinic and doctor details</p>
        </div>

        <main className="p-6">
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Clinic Name</label>
                <input value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Tagline</label>
                <input value={info.tagline} onChange={(e) => setInfo({ ...info, tagline: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Doctor Name</label>
                <input value={info.doctorName} onChange={(e) => setInfo({ ...info, doctorName: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Qualification</label>
                <input value={info.qualification} onChange={(e) => setInfo({ ...info, qualification: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Speciality</label>
                <input value={info.speciality} onChange={(e) => setInfo({ ...info, speciality: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Phone</label>
                <input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Email</label>
                <input value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Address</label>
                <textarea value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} className="w-full px-3 py-2 border rounded-lg" rows={3} />
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Button onClick={handleSave}>Save</Button>
              {saved && <span className="text-sm text-green-600">Saved</span>}
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}
