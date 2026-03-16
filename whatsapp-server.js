/**
 * WhatsApp Web.js Server
 * Standalone Node.js server that manages WhatsApp Web connection
 * Run with: node whatsapp-server.js
 * Default port: 3001
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');

const PORT = process.env.WHATSAPP_SERVER_PORT || 3001;
const KEYWORD = process.env.WHATSAPP_KEYWORD || 'Book';

const app = express();
app.use(express.json());

// Allow CORS from Next.js app
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// State
let state = {
  status: 'disconnected', // disconnected | qr | connecting | connected
  qrDataUrl: null,
  phoneNumber: null,
  messages: [],
};

// Broadcast to all WebSocket clients
function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(msg);
  });
}

// Initialize WhatsApp client
const client = new Client({
  authStrategy: new LocalAuth({ dataPath: './.whatsapp-session' }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  },
});

client.on('qr', async (qr) => {
  console.log('[WhatsApp] QR code received');
  state.status = 'qr';
  state.qrDataUrl = await qrcode.toDataURL(qr);
  broadcast({ type: 'qr', qrDataUrl: state.qrDataUrl });
});

client.on('loading_screen', (percent) => {
  console.log(`[WhatsApp] Loading: ${percent}%`);
  state.status = 'connecting';
  broadcast({ type: 'loading', percent });
});

client.on('authenticated', () => {
  console.log('[WhatsApp] Authenticated');
  state.status = 'connecting';
  state.qrDataUrl = null;
  broadcast({ type: 'authenticated' });
});

client.on('ready', async () => {
  console.log('[WhatsApp] Ready');
  state.status = 'connected';
  const info = client.info;
  state.phoneNumber = info?.wid?.user || null;
  broadcast({ type: 'ready', phoneNumber: state.phoneNumber });
});

client.on('disconnected', (reason) => {
  console.log('[WhatsApp] Disconnected:', reason);
  state.status = 'disconnected';
  state.qrDataUrl = null;
  state.phoneNumber = null;
  broadcast({ type: 'disconnected', reason });
});

async function handleMessage(msg) {
  try {
    const body = msg.body || '';
    const keyword = KEYWORD;

    console.log(`[WhatsApp] Message received from ${msg.from}: "${body.substring(0, 80)}"`);

    if (!body.toLowerCase().includes(keyword.toLowerCase())) {
      console.log(`[WhatsApp] Skipping - keyword "${keyword}" not found`);
      return;
    }

    const contact = await msg.getContact();
    const messageData = {
      id: msg.id._serialized,
      from: contact.pushname || contact.number || msg.from,
      text: body,
      timestamp: new Date(msg.timestamp * 1000).toISOString(),
      chatName: msg.from,
    };

    console.log('[WhatsApp] ✓ Message captured:', messageData.from, '-', body.substring(0, 50));
    state.messages.unshift(messageData);
    if (state.messages.length > 50) state.messages.pop();

    broadcast({ type: 'message', data: messageData });

    // Call Next.js webhook to parse the message
    try {
      const webhookUrl = process.env.NEXTJS_URL || 'http://localhost:3000';
      await fetch(`${webhookUrl}/api/whatsapp/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageData }),
      });
      console.log('[WhatsApp] Webhook called for parsing');
    } catch (webhookErr) {
      console.warn('[WhatsApp] Webhook call failed:', webhookErr.message);
    }
  } catch (err) {
    console.error('[WhatsApp] Error handling message:', err);
  }
}

// Listen for incoming messages AND messages you send (message_create covers both)
client.on('message', handleMessage);
client.on('message_create', async (msg) => {
  // Only process messages sent by others (fromMe = false already handled by 'message')
  // message_create fires for ALL messages including ones you send
  if (msg.fromMe) await handleMessage(msg);
});

// REST API endpoints
app.get('/status', (req, res) => {
  res.json({
    status: state.status,
    qrDataUrl: state.qrDataUrl,
    phoneNumber: state.phoneNumber,
  });
});

app.get('/messages', (req, res) => {
  res.json({ messages: state.messages });
});

app.post('/disconnect', async (req, res) => {
  try {
    await client.logout();
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

app.post('/keyword', (req, res) => {
  const { keyword } = req.body;
  if (keyword) {
    // Update in-memory keyword (restart needed for full effect)
    process.env.WHATSAPP_KEYWORD = keyword;
    res.json({ success: true, keyword });
  } else {
    res.status(400).json({ error: 'keyword required' });
  }
});

// WebSocket connection
wss.on('connection', (ws) => {
  console.log('[WhatsApp] WebSocket client connected');
  // Send current state immediately
  ws.send(JSON.stringify({ type: 'state', ...state }));
});

// Start
server.listen(PORT, () => {
  console.log(`[WhatsApp] Server running on http://localhost:${PORT}`);
  console.log(`[WhatsApp] WebSocket on ws://localhost:${PORT}`);
  console.log(`[WhatsApp] Monitoring keyword: "${KEYWORD}"`);
  client.initialize();
});
