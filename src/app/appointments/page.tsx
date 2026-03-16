"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/layout/SidebarComponent";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { TimeDisplay } from "@/components/layout/TimeDisplay";
import { getCurrentUser } from "@/lib/permissions";
import { appointmentDb, patientDb, slotDb, billingQueueDb, queueDb, queueItemDb } from "@/lib/db/database";
import { doctorSettingsDb } from "@/lib/db/doctor-panel";
import type { Appointment, Slot } from "@/types";

// Helper function to normalize date to YYYY-MM-DD format
// Handles both Date objects and string dates in various formats
function normalizeDateToYYYYMMDD(date: Date | string): string {
  let dateObj: Date;
  
  if (typeof date === 'string') {
    // Handle DD-MM-YYYY format (e.g., "13-03-2026")
    if (date.match(/^\d{2}-\d{2}-\d{4}$/)) {
      const [day, month, year] = date.split('-').map(Number);
      dateObj = new Date(year, month - 1, day, 0, 0, 0, 0);
    }
    // Handle DD/MM/YYYY format (e.g., "13/03/2026")
    else if (date.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const [day, month, year] = date.split('/').map(Number);
      dateObj = new Date(year, month - 1, day, 0, 0, 0, 0);
    }
    // Handle YYYY-MM-DD format (e.g., "2026-03-13")
    else if (date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = date.split('-').map(Number);
      dateObj = new Date(year, month - 1, day, 0, 0, 0, 0);
    }
    // Try parsing as ISO string or other formats
    else {
      dateObj = new Date(date);
    }
  } else {
    dateObj = new Date(date);
  }
  
  // Return in YYYY-MM-DD format
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function AppointmentsPage() {
  const router = useRouter();
  
  // Check authentication on mount
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push('/login');
    }
  }, [router]);
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "upcoming" | "past">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split("T")[0]);
  const [slotFilter, setSlotFilter] = useState<string>(() => {
    // Load slot filter from localStorage on mount
    if (typeof window !== 'undefined') {
      const today = new Date().toISOString().split("T")[0];
      const saved = localStorage.getItem('appointmentSlotFilter');
      const savedData = saved ? JSON.parse(saved) : null;
      
      // If saved data is from today, use it; otherwise reset to "all"
      if (savedData && savedData.date === today) {
        return savedData.slot;
      }
    }
    return "all";
  });
  const [sortBy, setSortBy] = useState<"latest" | "oldest" | "time">("latest");
  const [lastDateFilter, setLastDateFilter] = useState<string>(new Date().toISOString().split("T")[0]);
  const [onlineAppointmentFilter, setOnlineAppointmentFilter] = useState<"all" | "online">("all");
  const [syncNotification, setSyncNotification] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [syncStatus, setSyncStatus] = useState<{ lastSyncTime: string; lastPatientName: string; isAutoSyncing: boolean }>({
    lastSyncTime: '',
    lastPatientName: '',
    isAutoSyncing: false,
  });

  const loadAppointments = useCallback(() => {
    setIsLoading(true);
    
    // Load slots for filter
    const allSlots = slotDb.getActive() as Slot[];
    setSlots(allSlots);
    
    const allAppointments = appointmentDb.getAll() as Appointment[];
    console.log(`[Appointments] Loaded ${allAppointments.length} total appointments from database`);
    
    // MIGRATION: Assign token numbers to appointments that don't have them
    allAppointments.forEach((apt: any) => {
      if (!apt.tokenNumber || apt.tokenNumber === 0) {
        // Get all appointments for this slot and date
        const appointmentsForSlot = appointmentDb.getBySlot(new Date(apt.appointmentDate), apt.slotId) as any[];
        const maxTokenNumber = appointmentsForSlot.length > 0
          ? Math.max(...appointmentsForSlot.map((a: any) => a.tokenNumber || 0))
          : 0;
        const nextTokenNumber = maxTokenNumber + 1;
        
        // Update appointment with token number
        appointmentDb.update(apt.id, { tokenNumber: nextTokenNumber });
        console.log(`[Appointments] Assigned token number ${nextTokenNumber} to appointment ${apt.id}`);
      }
    });
    
    // MIGRATION: Fix priority for online appointments (should be 'normal', not 'doctor-priority')
    allAppointments.forEach((apt: any) => {
      if ((apt as any).isOnlineAppointment && apt.priority !== 'normal') {
        appointmentDb.update(apt.id, { priority: 'normal' });
        console.log(`[Appointments] Fixed priority for online appointment ${apt.id} from ${apt.priority} to normal`);
      }
    });
    
    // Re-fetch after token migration
    const allAppointmentsAfterTokenMigration = appointmentDb.getAll() as Appointment[];
    
    // Filter out appointments for deleted patients
    const validAppointments = allAppointmentsAfterTokenMigration.filter((apt) => {
      const patient = patientDb.getById(apt.patientId);
      return patient !== undefined && patient !== null;
    });
    
    console.log(`[Appointments] ${validAppointments.length} appointments have valid patients`);

    // MIGRATION: Sync old appointments with completed billing entries
    // If an appointment is 'medicines-prepared' but has a completed billing entry, mark it as completed
    validAppointments.forEach((apt) => {
      if (apt.status === 'medicines-prepared') {
        // Check if there's a completed billing entry for this appointment
        const allBillingItems = billingQueueDb.getAll() as any[];
        const completedBillingForApt = allBillingItems.find((item: any) => 
          item.appointmentId === apt.id && item.status === 'completed'
        );
        
        if (completedBillingForApt) {
          // Update appointment to completed
          appointmentDb.update(apt.id, { status: 'completed' });
          console.log('[Appointments] Migrated old appointment to completed:', apt.id);
        }
      }
    });
    
    // Re-fetch after billing migration
    const allAppointmentsAfterBillingMigration = appointmentDb.getAll() as Appointment[];
    const validAppointmentsAfterMigrationFiltered = allAppointmentsAfterBillingMigration.filter((apt) => {
      const patient = patientDb.getById(apt.patientId);
      return patient !== undefined && patient !== null;
    });
    
    console.log(`[Appointments] Date filter: ${dateFilter}`);
    
    // Filter by date if selected
    let filtered = dateFilter
      ? validAppointmentsAfterMigrationFiltered.filter((a: Appointment) => {
          // Normalize both dates to YYYY-MM-DD format for comparison
          const aptDateNormalized = normalizeDateToYYYYMMDD(a.appointmentDate);
          const filterDateNormalized = normalizeDateToYYYYMMDD(dateFilter);
          console.log(`[Appointments] Comparing: ${aptDateNormalized} === ${filterDateNormalized} for ${getPatientName(a.patientId)}`);
          return aptDateNormalized === filterDateNormalized;
        })
      : validAppointmentsAfterMigrationFiltered;
    
    console.log(`[Appointments] After date filter: ${filtered.length} appointments`);
    
    // Filter by slot if selected
    if (slotFilter !== "all") {
      filtered = filtered.filter((a: Appointment) => a.slotId === slotFilter);
      console.log(`[Appointments] After slot filter: ${filtered.length} appointments`);
    }
    
    const sortedAppointments = filtered.sort((a, b) => {
      // First, separate active and completed appointments
      const aCompleted = a.status === 'completed' ? 1 : 0;
      const bCompleted = b.status === 'completed' ? 1 : 0;
      
      // If one is completed and the other isn't, completed goes to bottom
      if (aCompleted !== bCompleted) {
        return aCompleted - bCompleted;
      }
      
      // Within same completion status, apply the selected sort order
      if (sortBy === "latest") {
        // Latest first (newest date first, then newest time)
        const dateCompare = new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime();
        if (dateCompare !== 0) return dateCompare;
        return b.appointmentTime.localeCompare(a.appointmentTime);
      } else if (sortBy === "oldest") {
        // Oldest first (oldest date first, then oldest time)
        const dateCompare = new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime();
        if (dateCompare !== 0) return dateCompare;
        return a.appointmentTime.localeCompare(b.appointmentTime);
      } else {
        // By time (earliest time first)
        const dateCompare = new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime();
        if (dateCompare !== 0) return dateCompare;
        return a.appointmentTime.localeCompare(b.appointmentTime);
      }
    });
    
    console.log(`[Appointments] Final sorted list: ${sortedAppointments.length} appointments`);
    sortedAppointments.forEach(apt => {
      const patient = patientDb.getById(apt.patientId) as any;
      console.log(`  - ${patient?.firstName} ${patient?.lastName} on ${new Date(apt.appointmentDate).toDateString()} at ${apt.appointmentTime}`);
    });
    
    setAppointments(sortedAppointments);
    setIsLoading(false);
  }, [dateFilter, slotFilter, sortBy]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    loadAppointments();
  }, [loadAppointments]);

  // Listen for billing completion events to refresh appointments
  useEffect(() => {
    const handleBillingComplete = () => {
      loadAppointments();
    };
    
    const handleGoogleSheetSync = (event: any) => {
      console.log('[Appointments] Google Sheet sync completed, reloading appointments');
      const detail = event.detail || {};
      const message = `✓ Synced ${detail.appointmentsCreated} appointments (${detail.appointmentsSkipped} skipped)`;
      
      setSyncNotification({ show: true, message, type: detail.success ? 'success' : 'error' });
      setTimeout(() => setSyncNotification({ show: false, message: '', type: 'success' }), 4000);
      
      loadAppointments();
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('billing-completed', handleBillingComplete);
      window.addEventListener('googleSheetSyncComplete', handleGoogleSheetSync);
      return () => {
        window.removeEventListener('billing-completed', handleBillingComplete);
        window.removeEventListener('googleSheetSyncComplete', handleGoogleSheetSync);
      };
    }
  }, [loadAppointments]);

  // Persist slot filter to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const today = new Date().toISOString().split("T")[0];
      localStorage.setItem('appointmentSlotFilter', JSON.stringify({
        date: today,
        slot: slotFilter
      }));
    }
  }, [slotFilter]);

  // Auto-sync appointments from Google Sheets every N minutes (based on settings)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Load sync status from localStorage on mount
    const loadSyncStatus = () => {
      try {
        const settings = localStorage.getItem('onlineAppointmentsSettings');
        if (settings) {
          const parsed = JSON.parse(settings);
          if (parsed.lastSyncTime) {
            // Extract just the time part (HH:MM:SS)
            const timeStr = parsed.lastSyncTime.split(', ')[1] || parsed.lastSyncTime;
            
            // Get the last synced patient name
            const allAppointments = appointmentDb.getAll() as any[];
            const lastAppointment = allAppointments
              .filter((apt: any) => apt.isOnlineAppointment)
              .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

            const lastPatientName = lastAppointment 
              ? getPatientName(lastAppointment.patientId)
              : '';

            setSyncStatus({
              lastSyncTime: timeStr,
              lastPatientName: lastPatientName,
              isAutoSyncing: false,
            });
          }
        }
      } catch (error) {
        console.error('[Appointments] Error loading sync status:', error);
      }
    };

    loadSyncStatus();

    const autoSync = async () => {
      try {
        const settings = localStorage.getItem('onlineAppointmentsSettings');
        if (!settings) return;

        const parsed = JSON.parse(settings);
        if (!parsed.autoSyncEnabled || !parsed.googleSheetLink) return;

        setSyncStatus(prev => ({ ...prev, isAutoSyncing: true }));

        // Import the sync function
        const { syncAppointmentsFromGoogleSheet } = await import('@/lib/google-sheets-sync');
        const result = await syncAppointmentsFromGoogleSheet(parsed.googleSheetLink);

        if (result.success && result.appointmentsCreated > 0) {
          // Get the last synced patient name
          const allAppointments = appointmentDb.getAll() as any[];
          const lastAppointment = allAppointments
            .filter((apt: any) => apt.isOnlineAppointment)
            .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

          const lastPatientName = lastAppointment 
            ? getPatientName(lastAppointment.patientId)
            : '';

          const now = new Date();
          const timeStr = now.toLocaleTimeString('en-IN', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
          });

          setSyncStatus({
            lastSyncTime: timeStr,
            lastPatientName: lastPatientName,
            isAutoSyncing: false,
          });

          // Reload appointments to show new ones
          loadAppointments();

          // Dispatch event for other components
          window.dispatchEvent(new CustomEvent('googleSheetSyncComplete', {
            detail: result
          }));
        } else {
          setSyncStatus(prev => ({ ...prev, isAutoSyncing: false }));
        }
      } catch (error) {
        console.error('[Appointments] Auto-sync error:', error);
        setSyncStatus(prev => ({ ...prev, isAutoSyncing: false }));
      }
    };

    // Get sync interval from settings (default to 1 minute)
    let syncIntervalMinutes = 1;
    try {
      const settings = localStorage.getItem('onlineAppointmentsSettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        syncIntervalMinutes = parsed.syncInterval || 1;
      }
    } catch (e) {
      console.error('[Appointments] Error reading sync interval:', e);
    }

    const intervalMs = syncIntervalMinutes * 60 * 1000;
    console.log(`[Appointments] Setting up auto-sync with interval: ${syncIntervalMinutes} minute(s)`);

    // Run auto-sync every N minutes
    const interval = setInterval(autoSync, intervalMs);

    // Also run once on mount
    autoSync();

    return () => clearInterval(interval);
  }, []);

  const getPatientName = (patientId: string): string => {
    const patient = patientDb.getById(patientId);
    if (patient) {
      const p = patient as { firstName: string; lastName: string };
      return `${p.firstName} ${p.lastName}`;
    }
    return "Unknown Patient";
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string): "success" | "warning" | "danger" | "default" | "info" => {
    switch (status) {
      case "scheduled":
        return "info";
      case "confirmed":
        return "success";
      case "checked-in":
        return "warning";
      case "in-progress":
        return "warning";
      case "sent-to-pharmacy":
        return "info";
      case "medicines-prepared":
        return "success";
      case "billed":
        return "info";
      case "completed":
        return "success";
      case "cancelled":
        return "danger";
      case "no-show":
        return "danger";
      default:
        return "default";
    }
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case "in-progress":
        return "Case Taking";
      case "sent-to-pharmacy":
        return "Sent to Pharmacy";
      case "medicines-prepared":
        return "Medicines Prepared";
      default:
        return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };
  const getTypeColor = (type: string): string => {
    switch (type) {
      case "new":
        return "bg-blue-100 text-blue-800";
      case "follow-up":
        return "bg-green-100 text-green-800";
      case "consultation":
        return "bg-purple-100 text-purple-800";
      case "emergency":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case "emergency":
        return "bg-red-100 text-red-800 border-red-300";
      case "vip":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "doctor-priority":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    console.log(`[Appointments Filter] Checking appointment: ${getPatientName(apt.patientId)} on ${new Date(apt.appointmentDate).toDateString()}`);
    
    if (statusFilter !== "all" && apt.status !== statusFilter) {
      console.log(`  ✗ Filtered out by status: ${apt.status} !== ${statusFilter}`);
      return false;
    }
    
    if (statusFilter === "all" && apt.status === "cancelled") {
      console.log(`  ✗ Filtered out: cancelled appointment`);
      return false;
    }
    
    if (onlineAppointmentFilter === "online" && !(apt as any).isOnlineAppointment) {
      console.log(`  ✗ Filtered out: not an online appointment (isOnlineAppointment=${(apt as any).isOnlineAppointment})`);
      return false;
    }
    
    console.log(`  ✓ Passed all filters`);
    return true;
  });

  const handleCheckIn = (appointmentId: string) => {
    appointmentDb.checkIn(appointmentId);
    loadAppointments();
  };

  const handleCancel = (appointmentId: string) => {
    if (confirm("Cancel this appointment?")) {
      appointmentDb.cancel(appointmentId, "Cancelled by staff");
      loadAppointments();
    }
  };
  
  const handleCallPatient = (appointmentId: string) => {
    // Get appointment details
    const appointment = appointmentDb.getById(appointmentId) as any;
    if (appointment) {
      // Check in the appointment
      appointmentDb.checkIn(appointmentId);
      
      // Get queue config and call patient
      const today = new Date();
      const activeSlots = slotDb.getActive() as any[];
      if (activeSlots.length > 0) {
        const config = queueDb.getOrCreate(today, activeSlots[0].id, activeSlots[0].name) as any;
        
        // ALWAYS create a NEW queue item for this call (don't reuse old ones)
        const patient = patientDb.getById(appointment.patientId) as any;
        const newItem = queueItemDb.create({
          queueConfigId: config.id,
          patientId: appointment.patientId,
          patientName: `${patient.firstName} ${patient.lastName}`,
          tokenNumber: appointment.tokenNumber, // Use appointment's token number, not random
          status: 'waiting',
          priority: 'normal',
          checkInTime: new Date(),
          slotName: activeSlots[0].name
        });
        
        const queueItem = newItem as any;
        
        // Call the patient in queue
        if (queueItem) {
          queueItemDb.call(queueItem.id);
          // Store the called queue item ID in localStorage so patient view knows who to display
          if (typeof window !== 'undefined') {
            localStorage.setItem('doctorPanelCalledQueueItemId', queueItem.id);
            localStorage.setItem('doctorPanelCurrentPatient', appointment.patientId);
            // Dispatch custom event to notify patient view immediately
            window.dispatchEvent(new CustomEvent('tokenCalled', { 
              detail: { queueItemId: queueItem.id, tokenNumber: queueItem.tokenNumber } 
            }));
            console.log('[Appointments] Called patient - stored queueItemId:', queueItem.id, 'tokenNumber:', queueItem.tokenNumber);
          }
        }
      }
      
      loadAppointments();
    }
  };
 
  const formatTime12h = (time: string): string => {
    if (!time) return "";
    const [h, m] = time.split(":").map((v) => parseInt(v, 10));
    const hour = ((h % 12) || 12).toString().padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    return `${hour}:${`${m}`.padStart(2, "0")} ${ampm}`;
  };
  
  const handlePrintToken = (appointment: Appointment) => {
    const patient = patientDb.getById(appointment.patientId) as any;
    
    // Load print settings from the unified printSettings key
    let tokenNote = "";
    try {
      const raw = doctorSettingsDb.get("printSettings");
      if (raw) {
        const parsed = JSON.parse(raw as string);
        tokenNote = parsed.tokenNote || "";
      }
    } catch {}
    
    const token = (appointment.tokenNumber as any) || "-";
    const name = patient ? `${patient.firstName} ${patient.lastName}` : "Unknown";
    const reg = patient ? patient.registrationNumber : "";
    const mobile = patient ? patient.mobileNumber : "";
    const session = appointment.slotName || (appointment.slotId ? ((slotDb.getById(appointment.slotId) as any)?.name || "") : "");
    const time = appointment.appointmentTime ? formatTime12h(appointment.appointmentTime) : "";
    
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Token</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
            .ticket { width: 280px; padding: 12px; }
            .header { text-align: center; margin-bottom: 8px; }
            .row { display: flex; justify-content: space-between; align-items: flex-start; font-size: 12px; margin-bottom: 4px; }
            .left { text-align: left; }
            .right { text-align: right; }
            .label { font-weight: 600; }
            .patient { font-size: 12px; line-height: 1.4; margin-bottom: 8px; }
            .token { text-align: center; font-size: 48px; font-weight: bold; margin: 8px 0; }
            .time { text-align: center; font-size: 14px; margin-bottom: 8px; }
            .footer { border-top: 1px dashed #999; padding-top: 6px; font-size: 11px; text-align: center; white-space: pre-wrap; }
          </style>
        </head>
        <body onload="window.print(); setTimeout(() => window.close(), 300);">
          <div class="ticket">
            <div class="header"><strong>Appointment Token</strong></div>
            <div class="row">
              <div class="left"><span class="label">${name}</span></div>
              ${reg ? `<div class="right">Reg: ${reg}</div>` : `<div></div>`}
            </div>
            <div class="row">
              ${mobile ? `<div class="left">Mob: ${mobile}</div>` : `<div></div>`}
              ${session ? `<div class="right">${session}</div>` : `<div></div>`}
            </div>
            <div class="token">${token}</div>
            ${time ? `<div class="time">Appointment time - ${time}</div>` : ``}
            ${tokenNote ? `<div class="footer">${tokenNote}</div>` : ``}
          </div>
        </body>
      </html>
    `;
    const w = window.open("", "_blank", "width=320,height=480");
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Sidebar />
        <div className={`transition-all duration-300 ${sidebarCollapsed ? "ml-16" : "ml-64"}`}>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? "ml-16" : "ml-64"
        }`}
      >
        <Header 
          title="Appointments" 
          subtitle="Manage patient appointments and queue"
          syncStatus={syncStatus}
          actions={
            <Link href="/appointments/new">
              <Button variant="primary" size="sm">
                + Book Appointment
              </Button>
            </Link>
          }
        />

        {/* Sync Notification Toast */}
        {syncNotification.show && (
          <div className={`fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg text-white z-50 animate-pulse ${
            syncNotification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          }`}>
            {syncNotification.message}
          </div>
        )}

        {/* Content */}
        <div className="p-3 space-y-3">
          {/* Filters */}
          <div className="bg-white rounded-lg border border-gray-200 p-2">
            <div className="flex gap-2 flex-wrap items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    setDateFilter(newDate);
                    
                    // Reset slot filter if date changed
                    if (newDate !== lastDateFilter) {
                      setSlotFilter("all");
                      setLastDateFilter(newDate);
                      
                      // Clear localStorage for new date
                      if (typeof window !== 'undefined') {
                        localStorage.removeItem('appointmentSlotFilter');
                      }
                    }
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slot</label>
                <select
                  value={slotFilter}
                  onChange={(e) => setSlotFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Slots</option>
                  {slots.map((slot) => {
                    const s = slot as Slot;
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "latest" | "oldest" | "time")}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="latest">Latest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="time">By Time</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="checked-in">Checked In</option>
                  <option value="in-progress">In Progress</option>
                  <option value="medicines-prepared">Medicines Prepared</option>
                  <option value="billed">Billed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="no-show">No Show</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={filter === "all" ? "primary" : "secondary"}
                  onClick={() => {
                    setFilter("all");
                    setDateFilter("");
                  }}
                >
                  All
                </Button>
                <Button
                  variant={filter === "upcoming" ? "primary" : "secondary"}
                  onClick={() => {
                    setFilter("upcoming");
                    setDateFilter(new Date().toISOString().split("T")[0]);
                  }}
                >
                  Today
                </Button>
                <Button
                  variant={onlineAppointmentFilter === "online" ? "primary" : "secondary"}
                  onClick={() => setOnlineAppointmentFilter(onlineAppointmentFilter === "online" ? "all" : "online")}
                >
                  Online Appointments
                </Button>
              </div>
            </div>
          </div>

          {/* Appointments List */}
          {filteredAppointments.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="text-gray-400 mb-4">
                <svg
                  className="mx-auto h-12 w-12"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments found</h3>
              <p className="text-gray-500 mb-4">
                {dateFilter ? "No appointments for this date" : "Get started by booking an appointment"}
              </p>
              <Link href="/appointments/new">
                <Button variant="primary">Book Appointment</Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-1">
              {filteredAppointments.map((appointment) => (
                <Card key={appointment.id} className={`p-1.5 ${appointment.status === 'completed' ? 'bg-gray-100 opacity-50' : ''}`}>
                  <div className="flex items-center gap-2">
                    {/* Token Number - Compact */}
                    <div className="text-center bg-blue-50 rounded px-1.5 py-0.5 min-w-[45px] border border-blue-200">
                      <div className="text-[9px] text-blue-600 font-medium leading-tight">Token</div>
                      <div className="text-lg font-bold text-blue-700 leading-tight">{appointment.tokenNumber || "-"}</div>
                    </div>
                    
                    {/* Date - Compact */}
                    <div className="text-center bg-gray-100 rounded px-1.5 py-0.5 min-w-[55px]">
                      <div className="text-[9px] text-gray-500 leading-tight">
                        {formatDate(appointment.appointmentDate).split(",")[0]}
                      </div>
                      <div className="text-base font-bold text-gray-900 leading-tight">
                        {new Date(appointment.appointmentDate).getDate()}
                      </div>
                    </div>
                    
                    {/* Patient Info - Using full width efficiently */}
                    <div className="flex-1 grid grid-cols-12 gap-1 items-center">
                      {/* Column 1: Patient Name & Priority (3 cols) */}
                      <div className="col-span-3">
                        <div className="flex items-center gap-1">
                          <h3 className="font-semibold text-sm text-gray-900 truncate">
                            {getPatientName(appointment.patientId)}
                          </h3>
                          {appointment.priority !== "normal" && (
                            <span className={`px-1 py-0.5 rounded text-[8px] border whitespace-nowrap ${getPriorityColor(appointment.priority)}`}>
                              {appointment.priority === "vip" ? "VIP" : appointment.priority === "emergency" ? "EMERGENCY" : "DR PRIORITY"}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      {/* Column 2: Contact Info (3 cols) */}
                      <div className="col-span-3 text-sm text-gray-700">
                        {(() => {
                          const patient = patientDb.getById(appointment.patientId) as any;
                          return patient ? (
                            <div>
                              <div>Regd: {patient.registrationNumber} | Mob: {patient.mobileNumber}</div>
                            </div>
                          ) : null;
                        })()}
                      </div>
                      
                      {/* Column 3: Appointment Details (2 cols) */}
                      <div className="col-span-2 text-sm text-gray-700">
                        <div>{appointment.appointmentTime} | {appointment.duration}m {appointment.slotName && `| ${appointment.slotName}`}</div>
                      </div>
                      
                      {/* Column 4: Badges (4 cols) */}
                      <div className="col-span-4 flex flex-wrap gap-1">
                        <span className={`px-2 py-1 rounded text-xs font-bold whitespace-nowrap ${getTypeColor(appointment.type)}`}>
                          {appointment.type.charAt(0).toUpperCase() + appointment.type.slice(1)}
                        </span>
                        <Badge variant={getStatusColor(appointment.status)} size="sm" className="text-xs px-2 py-1 font-bold whitespace-nowrap">
                          {getStatusLabel(appointment.status)}
                        </Badge>
                        {appointment.visitMode === "tele" && (
                          <span className="px-2 py-1 rounded text-xs font-bold bg-blue-100 text-blue-800 whitespace-nowrap">
                            Tele
                          </span>
                        )}
                        {/* Online Appointment Badge */}
                        {(appointment as any).isOnlineAppointment && (
                          <span className="relative group px-1.5 py-1 rounded text-xs font-bold bg-green-100 text-green-800 whitespace-nowrap cursor-help" title={appointment.notes || 'Online Appointment'}>
                            🌐
                            <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                              {appointment.notes || 'Online Appointment'}
                            </span>
                          </span>
                        )}
                        {/* Fee Status Badge */}
                        {((appointment as any).isFreeFollowUp) ? (
                          <span className="px-2 py-1 rounded text-xs font-bold bg-blue-100 text-blue-800 whitespace-nowrap">
                            Free FU
                          </span>
                        ) : (
                          <>
                            {appointment.feeStatus === "pending" && (
                              <span className="px-2 py-1 rounded text-xs font-bold bg-yellow-100 text-yellow-800 whitespace-nowrap">
                                Fee Pending
                              </span>
                            )}
                            {appointment.feeStatus === "paid" && (
                              <span className="px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-800 whitespace-nowrap">
                                Fee Paid
                              </span>
                            )}
                            {appointment.feeStatus === "exempt" && (
                              <span className="px-2 py-1 rounded text-xs font-bold bg-purple-100 text-purple-800 whitespace-nowrap">
                                Fee Exempt
                              </span>
                            )}
                          </>
                        )}

                      </div>
                    </div>
                    
                    {/* Actions - Compact but visible */}
                    <div className="flex gap-1.5 flex-shrink-0">
                      {["scheduled", "confirmed", "checked-in"].includes(appointment.status) && (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleCheckIn(appointment.id)}
                            className="text-xs px-2 py-1 whitespace-nowrap"
                          >
                            Check In
                          </Button>
                          <Link href={`/doctor-panel?patientId=${appointment.patientId}`}>
                            <Button variant="primary" size="sm" className="text-xs px-2 py-1 whitespace-nowrap">
                              Case Taking
                            </Button>
                          </Link>
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => handleCallPatient(appointment.id)}
                            className="text-xs px-2 py-1 whitespace-nowrap"
                          >
                            📢 Call
                          </Button>
                        </>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleCancel(appointment.id)}
                        className="text-xs px-2 py-1 whitespace-nowrap"
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePrintToken(appointment)}
                        title="Print Token"
                        className="px-2 py-1 text-xs whitespace-nowrap flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        Token
                      </Button>
                      <Link href={`/appointments/${appointment.id}`}>
                        <Button variant="secondary" size="sm" className="text-xs px-2 py-1 whitespace-nowrap">View</Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
