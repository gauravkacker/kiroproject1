"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/SidebarComponent";
import { Header } from "@/components/layout/Header";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/permissions";
import { syncAppointmentsFromGoogleSheet, startGoogleSheetPolling, stopGoogleSheetPolling } from "@/lib/google-sheets-sync";

export default function OnlineAppointmentsSettings() {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [googleSheetLink, setGoogleSheetLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [syncInterval, setSyncInterval] = useState(5);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");
  const [appointmentSource, setAppointmentSource] = useState<"googleSheet" | "whatsappParser">("googleSheet");
  const [whatsappParserEnabled, setWhatsappParserEnabled] = useState(false);
  const [whatsappParserGoogleSheetId, setWhatsappParserGoogleSheetId] = useState("");
  const [parserMessage, setParserMessage] = useState("");
  const [parsingLogs, setParsingLogs] = useState<any[]>([]);
  const [whatsappWebListenerEnabled, setWhatsappWebListenerEnabled] = useState(false);
  const [whatsappWebKeyword, setWhatsappWebKeyword] = useState("Book");
  const [whatsappWebStatus, setWhatsappWebStatus] = useState<"connected" | "disconnected" | "monitoring">("disconnected");

  // WhatsApp QR / whatsapp-web.js state
  const [waStatus, setWaStatus] = useState<"disconnected" | "qr" | "connecting" | "connected">("disconnected");
  const [waQrDataUrl, setWaQrDataUrl] = useState<string | null>(null);
  const [waPhone, setWaPhone] = useState<string | null>(null);
  const [waMessages, setWaMessages] = useState<any[]>([]);
  const [waServerError, setWaServerError] = useState(false);
  const [waStarting, setWaStarting] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/login");
    }
  }, [router]);

  // Load settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("onlineAppointmentsSettings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setGoogleSheetLink(parsed.googleSheetLink || "");
        setAutoSyncEnabled(parsed.autoSyncEnabled || false);
        setSyncInterval(parsed.syncInterval || 5);
        setLastSyncTime(parsed.lastSyncTime || "");
        setAppointmentSource(parsed.appointmentSource || "googleSheet");
        setWhatsappParserEnabled(parsed.whatsappParserEnabled || false);
        setWhatsappParserGoogleSheetId(parsed.whatsappParserGoogleSheetId || "");
      } catch (e) {
        console.error("Failed to load online appointments settings:", e);
      }
    }

    // Load parsing logs — merge browser localStorage + server-side memory
    const loadLogs = async () => {
      try {
        // Browser logs (from manual test parses done in the UI)
        const { getParsingLogs } = await import("@/lib/db/whatsapp-parser-storage");
        const browserLogs = getParsingLogs("default", 20);

        // Server logs (from webhook — WhatsApp messages received automatically)
        let serverLogs: any[] = [];
        try {
          const res = await fetch("/api/whatsapp/logs");
          const data = await res.json();
          serverLogs = data.logs || [];
        } catch {
          // server not reachable, skip
        }

        // Merge, deduplicate by id, sort newest first, keep top 5
        const merged = [...browserLogs, ...serverLogs];
        const seen = new Set<string>();
        const deduped = merged.filter(l => {
          if (seen.has(l.id)) return false;
          seen.add(l.id);
          return true;
        });
        deduped.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setParsingLogs(deduped.slice(0, 5));
      } catch (e) {
        console.error("Failed to load parsing logs:", e);
      }
    };
    loadLogs();

    // Check if WhatsApp Web is open
    const checkWhatsAppWeb = () => {
      try {
        if (typeof window !== 'undefined') {
          // Check for WhatsApp Web elements - try multiple selectors
          const selectors = [
            '[data-testid="chat-list"]',
            '[data-testid="main"]',
            '[data-testid="conversation-panel"]',
            '[data-testid="pane-side"]',
            '.two',  // WhatsApp Web main container class
            '[role="main"]',
            'canvas', // WhatsApp Web uses canvas for rendering
          ];
          
          let found = false;
          for (const selector of selectors) {
            if (document.querySelector(selector)) {
              found = true;
              break;
            }
          }
          
          if (found) {
            setWhatsappWebStatus("connected");
            console.log("[Settings] WhatsApp Web detected");
          } else {
            console.log("[Settings] WhatsApp Web not detected - trying alternative check");
            // Check if we're on web.whatsapp.com domain
            if (window.location.hostname.includes('web.whatsapp.com')) {
              setWhatsappWebStatus("connected");
              console.log("[Settings] WhatsApp Web detected via domain check");
            }
          }
        }
      } catch (e) {
        console.log("Error checking WhatsApp Web:", e);
      }
    };
    checkWhatsAppWeb();

    // Re-check every 5 seconds if not connected
    const checkInterval = setInterval(() => {
      checkWhatsAppWeb();
    }, 5000);
  }, []);

  // Handle auto-sync polling
  useEffect(() => {
    let timerId: NodeJS.Timeout | null = null;

    if (autoSyncEnabled && googleSheetLink) {
      console.log(`[Online Appointments] Starting auto-sync with interval: ${syncInterval} minutes`);
      timerId = startGoogleSheetPolling(googleSheetLink, syncInterval);
    } else if (autoSyncEnabled && !googleSheetLink) {
      console.warn('[Online Appointments] Auto-sync enabled but no Google Sheet link provided');
    }

    return () => {
      if (timerId) {
        console.log('[Online Appointments] Stopping auto-sync');
        stopGoogleSheetPolling(timerId);
      }
    };
  }, [autoSyncEnabled, googleSheetLink, syncInterval]);

  // Listen for sync completion events to update last sync time
  useEffect(() => {
    const handleSyncComplete = (event: any) => {
      const detail = event.detail || {};
      if (detail.success) {
        const timestamp = new Date().toLocaleString();
        setLastSyncTime(timestamp);
        
        // Update localStorage
        const saved = localStorage.getItem("onlineAppointmentsSettings");
        if (saved) {
          const parsed = JSON.parse(saved);
          parsed.lastSyncTime = timestamp;
          localStorage.setItem("onlineAppointmentsSettings", JSON.stringify(parsed));
        }
        
        console.log(`[Online Appointments] Updated last sync time: ${timestamp}`);
      }
    };
    
    if (typeof window !== 'undefined') {
      window.addEventListener('googleSheetSyncComplete', handleSyncComplete);
      
      // Also poll localStorage every 5 seconds to catch updates from other tabs/processes
      const pollInterval = setInterval(() => {
        const saved = localStorage.getItem("onlineAppointmentsSettings");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed.lastSyncTime && parsed.lastSyncTime !== lastSyncTime) {
              setLastSyncTime(parsed.lastSyncTime);
              console.log(`[Online Appointments] Detected updated last sync time: ${parsed.lastSyncTime}`);
            }
          } catch (e) {
            console.error('[Online Appointments] Error parsing settings:', e);
          }
        }
      }, 5000);
      
      return () => {
        window.removeEventListener('googleSheetSyncComplete', handleSyncComplete);
        clearInterval(pollInterval);
      };
    }
  }, [lastSyncTime]);

  // Poll WhatsApp server status + connect WebSocket
  useEffect(() => {
    if (appointmentSource !== "whatsappParser") return;

    let ws: WebSocket | null = null;
    let pollTimer: NodeJS.Timeout | null = null;

    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/whatsapp/status');
        const data = await res.json();
        if (data.error) { setWaServerError(true); return; }
        setWaServerError(false);
        setWaStatus(data.status);
        if (data.qrDataUrl) setWaQrDataUrl(data.qrDataUrl);
        if (data.phoneNumber) setWaPhone(data.phoneNumber);
      } catch {
        setWaServerError(true);
      }
    };

    const connectWs = () => {
      try {
        const wsUrl = (process.env.NEXT_PUBLIC_WHATSAPP_WS_URL || 'ws://localhost:3001');
        ws = new WebSocket(wsUrl);
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg.type === 'qr') { setWaQrDataUrl(msg.qrDataUrl); setWaStatus('qr'); }
            else if (msg.type === 'authenticated') { setWaStatus('connecting'); setWaQrDataUrl(null); }
            else if (msg.type === 'ready') { setWaStatus('connected'); setWaPhone(msg.phoneNumber); setWaQrDataUrl(null); }
            else if (msg.type === 'disconnected') { setWaStatus('disconnected'); setWaPhone(null); }
            else if (msg.type === 'message') {
              setWaMessages(prev => [msg.data, ...prev].slice(0, 20));
            } else if (msg.type === 'state') {
              setWaStatus(msg.status);
              if (msg.qrDataUrl) setWaQrDataUrl(msg.qrDataUrl);
              if (msg.phoneNumber) setWaPhone(msg.phoneNumber);
            }
          } catch {}
        };
        ws.onerror = () => setWaServerError(true);
        ws.onopen = () => setWaServerError(false);
      } catch {}
    };

    fetchStatus();
    connectWs();
    // Fallback poll every 5s in case WS fails
    pollTimer = setInterval(fetchStatus, 5000);

    return () => {
      ws?.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [appointmentSource]);

  const handleWaDisconnect = async () => {
    await fetch('/api/whatsapp/disconnect', { method: 'POST' });
    setWaStatus('disconnected');
    setWaPhone(null);
    setWaQrDataUrl(null);
  };

  const handleStartWaServer = async () => {
    setWaStarting(true);
    try {
      const res = await fetch('/api/whatsapp/start', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setWaServerError(false);
        // Trigger a status refresh
        const statusRes = await fetch('/api/whatsapp/status');
        const statusData = await statusRes.json();
        if (!statusData.error) {
          setWaStatus(statusData.status);
          if (statusData.qrDataUrl) setWaQrDataUrl(statusData.qrDataUrl);
        }
      }
    } catch {
      // still show error
    } finally {
      setWaStarting(false);
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    setSaveMessage("");

    try {
      if (googleSheetLink.trim()) {
        try {
          new URL(googleSheetLink);
        } catch {
          setSaveMessage("Invalid URL format. Please enter a valid Google Sheet link.");
          setIsSaving(false);
          return;
        }
      }

      const settings = {
        googleSheetLink: googleSheetLink.trim(),
        autoSyncEnabled,
        syncInterval,
        lastSyncTime,
        appointmentSource,
        whatsappParserEnabled,
        whatsappParserGoogleSheetId: whatsappParserGoogleSheetId.trim(),
      };
      localStorage.setItem("onlineAppointmentsSettings", JSON.stringify(settings));

      setSaveMessage("Settings saved successfully!");
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (error) {
      console.error("Error saving settings:", error);
      setSaveMessage("Error saving settings. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleManualSync = async () => {
    if (!googleSheetLink.trim()) {
      setSyncMessage("Please enter a Google Sheet link first.");
      return;
    }

    setIsSyncing(true);
    setSyncMessage("");

    try {
      const result = await syncAppointmentsFromGoogleSheet(googleSheetLink);
      
      if (result.success) {
        const timestamp = new Date().toLocaleString();
        setLastSyncTime(timestamp);
        
        const saved = localStorage.getItem("onlineAppointmentsSettings");
        if (saved) {
          const parsed = JSON.parse(saved);
          parsed.lastSyncTime = timestamp;
          localStorage.setItem("onlineAppointmentsSettings", JSON.stringify(parsed));
        }

        setSyncMessage(
          `✓ ${result.message} (${result.appointmentsCreated} created, ${result.appointmentsSkipped} skipped)`
        );
      } else {
        setSyncMessage(`✗ ${result.message}`);
      }

      if (result.errors.length > 0) {
        console.warn("Sync errors:", result.errors);
      }
      
      // Dispatch event to notify other pages (like appointments) to refresh
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('googleSheetSyncComplete', { 
          detail: { 
            appointmentsCreated: result.appointmentsCreated, 
            appointmentsSkipped: result.appointmentsSkipped,
            success: result.success,
            message: result.message
          }
        }));
        
        // Play notification sound
        try {
          const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBg==');
          audio.play().catch(() => {});
        } catch (e) {
          console.log('[Google Sheets Sync] Could not play notification sound');
        }
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setSyncMessage(`✗ Sync failed: ${errorMsg}`);
      console.error("Sync error:", error);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncMessage(""), 5000);
    }
  };

  const handleClear = () => {
    setGoogleSheetLink("");
    setSaveMessage("");
  };

  const handleWhatsAppWebToggle = async () => {
    try {
      // Dynamically import the listener functions
      const listenerModule = await import("@/lib/whatsapp-web-listener");
      const { startWhatsAppWebListener, stopWhatsAppWebListener } = listenerModule;

      if (!whatsappWebListenerEnabled) {
        // Just start the listener - don't check status since WhatsApp Web is in a different tab
        const userConfirmed = window.confirm(
          "Make sure:\n" +
          "1. WhatsApp Web is open in this browser (https://web.whatsapp.com)\n" +
          "2. You've scanned the QR code with your phone\n" +
          "3. Your chats have fully loaded\n\n" +
          "Click OK to enable listener."
        );
        
        if (!userConfirmed) {
          setParserMessage("✗ Please open WhatsApp Web first: https://web.whatsapp.com");
          setTimeout(() => setParserMessage(""), 5000);
          return;
        }

        // Start listener
        startWhatsAppWebListener({
          enabled: true,
          googleSheetId: whatsappParserGoogleSheetId,
          keyword: whatsappWebKeyword,
          autoAppend: true,
          autoCreate: false,
        });

        setWhatsappWebListenerEnabled(true);
        setWhatsappWebStatus("monitoring");
        setParserMessage("✓ WhatsApp Web listener started. Monitoring for messages with '" + whatsappWebKeyword + "' keyword.");
      } else {
        // Stop listener
        stopWhatsAppWebListener();
        setWhatsappWebListenerEnabled(false);
        setWhatsappWebStatus("disconnected");
        setParserMessage("✓ WhatsApp Web listener stopped.");
      }

      setTimeout(() => setParserMessage(""), 5000);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setParserMessage(`✗ Error: ${errorMsg}`);
      console.error('[Settings] Toggle error:', error);
      setTimeout(() => setParserMessage(""), 5000);
    }
  };

  const handleParseMessage = async (message: string) => {
    if (!message.trim()) {
      setParserMessage("Please enter a message to parse");
      return;
    }

    try {
      // Import the parser
      const { parseWhatsAppMessage } = await import("@/lib/whatsapp-parser");
      const { validateParsedAppointment } = await import("@/lib/whatsapp-validator");
      const { appendToGoogleSheet } = await import("@/lib/google-sheets-service");
      const { addParsingLog, generateLogId } = await import("@/lib/db/whatsapp-parser-storage");

      // Parse the message
      const parseResult = parseWhatsAppMessage(message);

      if (!parseResult.success) {
        setParserMessage(`✗ Parsing failed: ${parseResult.error}`);
        
        // Log the failed parse
        const log = {
          id: generateLogId(),
          timestamp: new Date().toISOString(),
          message,
          result: parseResult,
          clinicId: "default",
        };
        addParsingLog(log);
        
        return;
      }

      // Validate the parsed data
      const validationResult = validateParsedAppointment(parseResult.data!);

      if (!validationResult.valid) {
        setParserMessage(`✗ Validation failed: ${validationResult.errors.join(", ")}`);
        
        // Log the failed validation
        const log = {
          id: generateLogId(),
          timestamp: new Date().toISOString(),
          message,
          result: parseResult,
          validationResult,
          clinicId: "default",
        };
        addParsingLog(log);
        
        return;
      }

      // Append to Google Sheet if configured
      let appendResult = undefined;
      if (whatsappParserGoogleSheetId.trim()) {
        console.log('[Settings] Appending to Google Sheet:', whatsappParserGoogleSheetId);
        appendResult = await appendToGoogleSheet(whatsappParserGoogleSheetId, parseResult.data!);
        console.log('[Settings] Append result:', appendResult);
      } else {
        console.warn('[Settings] No Google Sheet ID configured');
      }

      // Log the successful parse
      const log = {
        id: generateLogId(),
        timestamp: new Date().toISOString(),
        message,
        result: parseResult,
        validationResult,
        appendResult,
        clinicId: "default",
      };
      addParsingLog(log);

      // Update parsing logs display
      const { getParsingLogs } = await import("@/lib/db/whatsapp-parser-storage");
      const logs = getParsingLogs("default", 5);
      setParsingLogs(logs);

      if (appendResult?.success) {
        setParserMessage(`✓ Successfully parsed and appended appointment for ${parseResult.data!.name}`);
      } else if (appendResult?.error) {
        setParserMessage(`✓ Parsed appointment for ${parseResult.data!.name}, but append failed: ${appendResult.error}`);
      } else {
        setParserMessage(`✓ Successfully parsed appointment for ${parseResult.data!.name}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setParserMessage(`✗ Error: ${errorMsg}`);
      console.error('[Settings] Parse error:', error);
    }

    setTimeout(() => setParserMessage(""), 5000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />

      <div className={`transition-all duration-300 ${sidebarCollapsed ? "ml-16" : "ml-64"}`}>
        <Header
          title="Online Appointments"
          subtitle="Configure online appointment settings and integrations"
        />

        <main className="p-6">
          <div className="max-w-2xl">
            {/* Appointment Source Selection Card */}
            <Card className="mb-6">
              <CardHeader
                title="Appointment Source"
                subtitle="Choose how you want to receive online appointments"
              />

              <div className="p-6 space-y-4">
                <div className="space-y-3">
                  <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors" style={{borderColor: appointmentSource === "googleSheet" ? "#3b82f6" : "#e5e7eb", backgroundColor: appointmentSource === "googleSheet" ? "#eff6ff" : "#f9fafb"}}>
                    <input
                      type="radio"
                      name="appointmentSource"
                      value="googleSheet"
                      checked={appointmentSource === "googleSheet"}
                      onChange={(e) => setAppointmentSource(e.target.value as "googleSheet" | "whatsappParser")}
                      className="w-4 h-4 text-blue-600"
                    />
                    <div className="ml-3">
                      <p className="font-medium text-gray-900">Option 1: Google Sheet</p>
                      <p className="text-sm text-gray-600">Manually enter appointments in a Google Sheet, system syncs automatically</p>
                    </div>
                  </label>

                  <label className="flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors" style={{borderColor: appointmentSource === "whatsappParser" ? "#3b82f6" : "#e5e7eb", backgroundColor: appointmentSource === "whatsappParser" ? "#eff6ff" : "#f9fafb"}}>
                    <input
                      type="radio"
                      name="appointmentSource"
                      value="whatsappParser"
                      checked={appointmentSource === "whatsappParser"}
                      onChange={(e) => setAppointmentSource(e.target.value as "googleSheet" | "whatsappParser")}
                      className="w-4 h-4 text-blue-600"
                    />
                    <div className="ml-3">
                      <p className="font-medium text-gray-900">Option 2: WhatsApp Parser</p>
                      <p className="text-sm text-gray-600">Patients send appointment details via WhatsApp, system parses and creates appointments</p>
                    </div>
                  </label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? "Saving..." : "Save Selection"}
                  </Button>
                </div>
              </div>
            </Card>

            {/* WhatsApp Parser Section */}
            {appointmentSource === "whatsappParser" && (
              <Card className="mb-6">
                <CardHeader
                  title="WhatsApp Message Parser"
                  subtitle="Parse WhatsApp messages and create appointments"
                />

                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Google Sheet ID (for appending parsed data)
                    </label>
                    <input
                      type="text"
                      value={whatsappParserGoogleSheetId}
                      onChange={(e) => setWhatsappParserGoogleSheetId(e.target.value)}
                      placeholder="Spreadsheet ID or full URL"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      Optional: Parsed appointments will be appended to this Google Sheet
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Enable WhatsApp Parser
                      </label>
                      <p className="text-xs text-gray-500">
                        Activate WhatsApp message parsing for appointments
                      </p>
                    </div>
                    <button
                      onClick={() => setWhatsappParserEnabled(!whatsappParserEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        whatsappParserEnabled ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          whatsappParserEnabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {parserMessage && (
                    <div
                      className={`p-3 rounded-lg text-sm ${
                        parserMessage.includes("successfully")
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {parserMessage}
                    </div>
                  )}

                  {whatsappParserEnabled && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Test Message Parser
                      </label>
                      <textarea
                        placeholder="Paste a WhatsApp message here to test parsing..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        rows={4}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && e.ctrlKey) {
                            handleParseMessage(e.currentTarget.value);
                          }
                        }}
                        id="testMessageInput"
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Example: "Name: John Doe, Phone: 9876543210, Date: 15-03-2026, Time: 2:30 PM"
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const input = document.getElementById("testMessageInput") as HTMLTextAreaElement;
                          if (input) {
                            handleParseMessage(input.value);
                          }
                        }}
                        className="mt-3"
                      >
                        Test Parse
                      </Button>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="primary"
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save WhatsApp Parser Settings"}
                    </Button>
                  </div>

                  {/* Parsing Logs Display */}
                  {whatsappParserEnabled && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">
                        Recent Parsing Logs
                      </h3>
                      {parsingLogs.length === 0 ? (
                        <p className="text-xs text-gray-500">No parsing logs yet</p>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {parsingLogs.map((log: any) => (
                            <div key={log.id} className="p-3 bg-gray-50 rounded border border-gray-200 text-xs">
                              <div className="flex justify-between items-start mb-1">
                                <span className="font-mono text-gray-600">{log.timestamp}</span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  log.result.success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                                }`}>
                                  {log.result.success ? "Success" : "Failed"}
                                </span>
                              </div>
                              {log.result.error && (
                                <p className="text-red-600">{log.result.error}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* WhatsApp Web Listener Section */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">
                      WhatsApp Connection
                    </h3>
                    <p className="text-xs text-gray-600 mb-4">
                      Connect your WhatsApp to automatically capture appointment messages. Scan the QR code with your phone.
                    </p>

                    {waServerError ? (
                      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <p className="text-sm font-medium text-red-700 mb-1">WhatsApp server not running</p>
                        <p className="text-xs text-red-600 mb-3">Click below to start it automatically, or run manually:</p>
                        <Button
                          variant="primary"
                          onClick={handleStartWaServer}
                          disabled={waStarting}
                          className="mb-3"
                        >
                          {waStarting ? "Starting..." : "▶ Start WhatsApp Server"}
                        </Button>
                        <code className="block text-xs bg-red-100 rounded p-2 font-mono mt-2">node whatsapp-server.js</code>
                        <p className="text-xs text-red-500 mt-2">First time? Run: <code className="font-mono">npm install whatsapp-web.js qrcode express ws</code></p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Status bar */}
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                          <div>
                            <span className="text-sm font-medium text-gray-900">Status: </span>
                            <span className={`text-sm font-semibold ${
                              waStatus === "connected" ? "text-green-600" :
                              waStatus === "qr" ? "text-yellow-600" :
                              waStatus === "connecting" ? "text-blue-600" :
                              "text-gray-500"
                            }`}>
                              {waStatus === "connected" ? `🟢 Connected${waPhone ? ` (+${waPhone})` : ""}` :
                               waStatus === "qr" ? "📱 Scan QR Code" :
                               waStatus === "connecting" ? "🔄 Connecting..." :
                               "⚫ Disconnected"}
                            </span>
                          </div>
                          {waStatus === "connected" && (
                            <Button variant="outline" onClick={handleWaDisconnect} className="text-xs">
                              Disconnect
                            </Button>
                          )}
                        </div>

                        {/* QR Code */}
                        {waStatus === "qr" && waQrDataUrl && (
                          <div className="flex flex-col items-center p-4 bg-white rounded-lg border-2 border-yellow-300">
                            <p className="text-sm font-medium text-gray-700 mb-3">
                              Open WhatsApp on your phone → Linked Devices → Link a Device
                            </p>
                            <img src={waQrDataUrl} alt="WhatsApp QR Code" className="w-48 h-48" />
                            <p className="text-xs text-gray-500 mt-2">QR code refreshes automatically</p>
                          </div>
                        )}

                        {waStatus === "connecting" && (
                          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 text-center">
                            <p className="text-sm text-blue-700">Authenticating with WhatsApp...</p>
                          </div>
                        )}

                        {/* Keyword */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Keyword to Monitor
                          </label>
                          <input
                            type="text"
                            value={whatsappWebKeyword}
                            onChange={(e) => setWhatsappWebKeyword(e.target.value)}
                            placeholder="e.g., Book, Appointment, Schedule"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Messages containing this keyword will be automatically parsed
                          </p>
                        </div>

                        {/* Recent messages */}
                        {waMessages.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-gray-700 mb-2">Recent Captured Messages</p>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {waMessages.map((m, i) => (
                                <div key={i} className="p-2 bg-green-50 rounded border border-green-200 text-xs">
                                  <div className="flex justify-between text-gray-500 mb-1">
                                    <span className="font-medium">{m.from}</span>
                                    <span>{new Date(m.timestamp).toLocaleTimeString()}</span>
                                  </div>
                                  <p className="text-gray-700">{m.text}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {appointmentSource === "googleSheet" && (
              <>
                <Card className="mb-6">
                  <CardHeader
                    title="Google Sheet Integration"
                    subtitle="Link your Google Sheet for online appointment management"
                  />

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Google Sheet Link
                  </label>
                  <input
                    type="url"
                    value={googleSheetLink}
                    onChange={(e) => setGoogleSheetLink(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Paste the full URL of your Google Sheet. Make sure it's shared and accessible.
                  </p>
                </div>

                {saveMessage && (
                  <div
                    className={`p-3 rounded-lg text-sm ${
                      saveMessage.includes("successfully")
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {saveMessage}
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? "Saving..." : "Save Settings"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleClear}
                    disabled={isSaving || !googleSheetLink}
                  >
                    Clear
                  </Button>
                  {googleSheetLink && (
                    <Button
                      variant="outline"
                      onClick={() => window.open(googleSheetLink, "_blank")}
                    >
                      Open Sheet
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Auto Sync Settings Card */}
            {googleSheetLink && (
              <Card className="mb-6">
                <CardHeader
                  title="Automatic Sync"
                  subtitle="Configure automatic appointment syncing from Google Sheet"
                />

                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Enable Auto Sync
                      </label>
                      <p className="text-xs text-gray-500">
                        Automatically check Google Sheet for new appointments
                      </p>
                    </div>
                    <button
                      onClick={() => setAutoSyncEnabled(!autoSyncEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        autoSyncEnabled ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          autoSyncEnabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {autoSyncEnabled && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sync Interval (minutes)
                      </label>
                      <select
                        value={syncInterval}
                        onChange={(e) => setSyncInterval(parseInt(e.target.value))}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value={1}>Every 1 minute</option>
                        <option value={5}>Every 5 minutes</option>
                        <option value={10}>Every 10 minutes</option>
                        <option value={15}>Every 15 minutes</option>
                        <option value={30}>Every 30 minutes</option>
                        <option value={60}>Every 1 hour</option>
                      </select>
                    </div>
                  )}

                  {lastSyncTime && (
                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-xs text-blue-600">
                        Last synced: {lastSyncTime}
                      </p>
                    </div>
                  )}

                  {syncMessage && (
                    <div
                      className={`p-3 rounded-lg text-sm ${
                        syncMessage.includes("✓")
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {syncMessage}
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="primary"
                      onClick={handleManualSync}
                      disabled={isSyncing || !googleSheetLink}
                    >
                      {isSyncing ? "Syncing..." : "Sync Now"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save Auto Sync Settings"}
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* Information Card */}
            <Card>
              <CardHeader
                title="How to Use"
                subtitle="Setup instructions for Google Sheet integration"
              />

              <div className="p-6 space-y-4 text-sm text-gray-600">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    1. Create a Google Sheet
                  </h3>
                  <p>
                    Create a new Google Sheet with the following columns (in this exact order):
                  </p>
                  <div className="mt-2 p-3 bg-gray-50 rounded border border-gray-200 font-mono text-xs">
                    <div>Timestamp | Name | Mobile | Date | Session | Time | Status</div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    2. Fill in the Data
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li><strong>Timestamp:</strong> When the entry was created (auto-generated)</li>
                    <li><strong>Name:</strong> Patient's full name (must match exactly with your system)</li>
                    <li><strong>Mobile:</strong> Patient's mobile number (must match exactly)</li>
                    <li><strong>Date:</strong> Appointment date (DD/MM/YYYY or YYYY-MM-DD)</li>
                    <li><strong>Session:</strong> Morning or Evening (must match your slot names)</li>
                    <li><strong>Time:</strong> Appointment time (HH:MM format, e.g., 10:30)</li>
                    <li><strong>Status:</strong> Only "Confirmed" appointments will be synced</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    3. Share the Sheet
                  </h3>
                  <p>
                    Click "Share" and set permissions to "Anyone with the link can view"
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    4. Copy the Link
                  </h3>
                  <p>
                    Copy the full URL from your browser's address bar and paste it above
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">
                    5. Save and Sync
                  </h3>
                  <p>
                    Click "Save Settings" to store the link, then enable "Auto Sync" to automatically check for new appointments every few minutes
                  </p>
                </div>

                <div className="p-3 bg-blue-50 rounded border border-blue-200">
                  <p className="text-xs text-blue-700">
                    <strong>Note:</strong> The system will automatically match patients by name and mobile number, find the corresponding slot and time, and create appointments for all "Confirmed" entries.
                  </p>
                </div>
              </div>
            </Card>
            </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
