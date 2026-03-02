 "use client";
 
 import React, { useEffect, useState } from "react";
 import { Sidebar } from "@/components/layout/Sidebar";
 import { Card } from "@/components/ui/Card";
 import { Button } from "@/components/ui/Button";
 import { Input } from "@/components/ui/Input";
 import { doctorSettingsDb } from "@/lib/db/doctor-panel";
 
 export default function PrintSettingsPage() {
  const [tokenNote, setTokenNote] = useState<string>(() => {
    try {
      const raw = doctorSettingsDb.get("tokenPrintSettings");
      if (raw) {
        const parsed = JSON.parse(raw as string);
        return parsed.tokenNote || "";
      }
    } catch {}
    return "";
  });
   const [isSaving, setIsSaving] = useState(false);
  const [billPrefix, setBillPrefix] = useState<string>(() => {
    try {
      const raw = doctorSettingsDb.get("billNumberSettings");
      if (raw) return (JSON.parse(raw as string).prefix || "") as string;
    } catch {}
    return "INV-";
  });
  const [billNextNumber, setBillNextNumber] = useState<number>(() => {
    try {
      const raw = doctorSettingsDb.get("billNumberSettings");
      if (raw) return Number(JSON.parse(raw as string).nextNumber || 1);
    } catch {}
    return 1;
  });
  const [billThermal, setBillThermal] = useState<boolean>(() => {
    try {
      const raw = doctorSettingsDb.get("printSettings");
      if (raw) return !!(JSON.parse(raw as string).billThermal);
    } catch {}
    return true;
  });
  const [billWidth, setBillWidth] = useState<number>(() => {
    try {
      const raw = doctorSettingsDb.get("printSettings");
      if (raw) return Number(JSON.parse(raw as string).billWidth || 280);
    } catch {}
    return 280;
  });
 
   const handleSave = () => {
     setIsSaving(true);
    const payload = { tokenNote };
     doctorSettingsDb.set("tokenPrintSettings", JSON.stringify(payload), "doctor");
    // Save bill numbering
    doctorSettingsDb.set("billNumberSettings", JSON.stringify({ prefix: billPrefix, nextNumber: billNextNumber }), "doctor");
    // Save print preferences
    const psRaw = doctorSettingsDb.get("printSettings");
    let ps: any = {};
    try { ps = psRaw ? JSON.parse(psRaw as string) : {}; } catch {}
    ps.billThermal = billThermal;
    ps.billWidth = billWidth;
    doctorSettingsDb.set("printSettings", JSON.stringify(ps), "doctor");
     setTimeout(() => setIsSaving(false), 400);
     alert("Token print note saved.");
   };
 
   return (
     <div className="min-h-screen bg-gray-50">
       <Sidebar />
       <main className="ml-64 p-6">
         <div className="max-w-3xl mx-auto space-y-6">
           <h1 className="text-2xl font-bold">Print Settings</h1>
 
           <Card className="p-4">
             <h2 className="text-lg font-semibold mb-2">Token Print Note</h2>
             <p className="text-sm text-gray-600 mb-3">
               This note appears at the bottom of the appointment token printout (thermal).
             </p>
             <textarea
               value={tokenNote}
               onChange={(e) => setTokenNote(e.target.value)}
               placeholder="Enter a short note for patients..."
               className="w-full border rounded-lg px-3 py-2 min-h-[120px]"
             />
             <div className="mt-3">
               <Button onClick={handleSave} disabled={isSaving}>
                 {isSaving ? "Saving..." : "Save"}
               </Button>
             </div>
           </Card>
          
          <Card className="p-4">
            <h2 className="text-lg font-semibold mb-2">Bill Numbering</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">Invoice Prefix</label>
                <Input value={billPrefix} onChange={(e) => setBillPrefix(e.target.value)} placeholder="INV-" />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Next Invoice Number</label>
                <Input type="number" value={billNextNumber} onChange={(e) => setBillNextNumber(parseInt(e.target.value || "1", 10))} />
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <h2 className="text-lg font-semibold mb-2">Bill Print (Thermal)</h2>
            <div className="flex items-center gap-3 mb-3">
              <input id="bill-thermal" type="checkbox" checked={billThermal} onChange={(e) => setBillThermal(e.target.checked)} />
              <label htmlFor="bill-thermal" className="text-sm text-gray-700">Use Thermal Layout</label>
            </div>
            <div className="max-w-xs">
              <label className="block text-sm text-gray-700 mb-1">Paper Width (px)</label>
              <Input type="number" value={billWidth} onChange={(e) => setBillWidth(parseInt(e.target.value || "280", 10))} />
            </div>
          </Card>
 
           <Card className="p-4">
             <h2 className="text-lg font-semibold mb-2">Preview</h2>
            <div className="border rounded p-3 w-[280px] bg-white">
              <div className="text-center font-semibold mb-1 text-sm">Appointment Token</div>
              <div className="flex items-start justify-between text-xs text-gray-700 mb-1">
                <div className="font-semibold">Patient Name</div>
                <div>Reg: REG12345</div>
              </div>
              <div className="flex items-start justify-between text-xs text-gray-700 mb-2">
                <div>Mob: 9876543210</div>
                <div>Morning</div>
              </div>
              <div className="text-center text-4xl font-bold my-2">12</div>
              <div className="text-center text-sm mb-2">Appointment time - 10:30 AM</div>
               {tokenNote && (
                 <div className="border-t border-dashed pt-2 text-[11px] text-gray-700 whitespace-pre-wrap">
                   {tokenNote}
                 </div>
               )}
             </div>
           </Card>
         </div>
       </main>
     </div>
   );
 }
