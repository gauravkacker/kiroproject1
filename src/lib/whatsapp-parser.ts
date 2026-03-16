/**
 * WhatsApp Message Parser
 * Extracts appointment details from WhatsApp message text
 */

/**
 * Represents a parsed appointment extracted from WhatsApp message
 */
export interface ParsedAppointment {
  name: string;           // Patient name
  phone: string;          // 10-digit phone number without formatting
  date: string;           // YYYY-MM-DD format
  time: string;           // HH:MM format (24-hour)
  service?: string;       // Optional service/department
  notes?: string;         // Optional additional notes
}

/**
 * Result of parsing a WhatsApp message
 */
export interface ParsingResult {
  success: boolean;
  data?: ParsedAppointment;
  error?: string;         // Specific error message if parsing failed
}

/**
 * Extracted components from a message
 */
export interface ExtractedComponents {
  name: string | null;
  phone: string | null;
  date: string | null;
  time: string | null;
  service?: string | null;
  notes?: string | null;
}

/**
 * Parse a WhatsApp message to extract appointment details
 * @param message - The WhatsApp message text to parse
 * @returns ParsingResult with extracted appointment or error
 */
export function parseWhatsAppMessage(message: string): ParsingResult {
  if (!message || typeof message !== 'string') {
    return {
      success: false,
      error: 'Message is required',
    };
  }

  // Normalize the message
  const normalized = normalizeMessage(message);

  if (!normalized) {
    return {
      success: false,
      error: 'Message is empty after normalization',
    };
  }

  // Extract components
  const name = extractName(normalized);
  const phone = extractPhone(normalized);
  const date = extractDate(normalized);
  const time = extractTime(normalized);

  // Validate that we have at least the required fields
  if (!name || !phone || !date || !time) {
    const missing: string[] = [];
    if (!name) missing.push('name');
    if (!phone) missing.push('phone');
    if (!date) missing.push('date');
    if (!time) missing.push('time');

    return {
      success: false,
      error: `Could not extract required fields: ${missing.join(', ')}`,
    };
  }

  // Create the parsed appointment
  const appointment: ParsedAppointment = {
    name,
    phone,
    date,
    time,
  };

  return {
    success: true,
    data: appointment,
  };
}

/**
 * Extract patient name from message text
 * @param text - Normalized message text
 * @returns Extracted name or null
 */
export function extractName(text: string): string | null {
  if (!text) return null;

  // Pattern 1: "name: john doe" or "name:john doe"
  let match = text.match(/name\s*:\s*([a-z\s]+?)(?=\s*(?:phone|date|time|service|notes|$))/i);
  if (match) {
    const name = match[1].trim();
    if (name.length >= 2) return name;
  }

  // Pattern 2: "john doe phone:" or "john doe 9876543210"
  // Extract words before phone number or date
  match = text.match(/^([a-z\s]+?)(?:\s+(?:phone|date|time|service|notes|[+\d]|\d{1,2}[-/]))/i);
  if (match) {
    const name = match[1].trim();
    if (name.length >= 2 && !name.match(/^\d+$/)) {
      return name;
    }
  }

  // Pattern 3: First 1-3 words that are not numbers or dates
  const words = text.split(/\s+/);
  let nameWords: string[] = [];
  
  for (const word of words) {
    // Stop if we hit a phone number, date, or time pattern
    if (word.match(/^\d{10}$/) ||           // 10 digits
        word.match(/^\+\d+/) ||              // Country code
        word.match(/^\d{1,2}[-/]/) ||        // Date start
        word.match(/^\d{1,2}:\d{2}/) ||      // Time
        word.match(/^(phone|date|time|service|notes)/) ||
        nameWords.length >= 3) {
      break;
    }
    
    // Only add if it looks like a name (not all numbers)
    if (!word.match(/^\d+$/) && word.length > 0) {
      nameWords.push(word);
    }
  }

  if (nameWords.length >= 1) {
    const name = nameWords.join(' ');
    if (name.length >= 2) return name;
  }

  return null;
}

/**
 * Extract phone number from message text
 * @param text - Normalized message text
 * @returns 10-digit phone number or null
 */
export function extractPhone(text: string): string | null {
  if (!text) return null;
  
  // Find all sequences of digits (including those with country codes)
  const digitSequences: Array<{ value: string; index: number }> = [];
  
  // Match phone numbers with country codes like +91, +1, etc.
  const countryCodeRegex = /\+\d{1,3}[\s\-]?(\d{10})/g;
  let match;
  while ((match = countryCodeRegex.exec(text)) !== null) {
    // Extract just the 10 digits after country code
    const digits = match[1];
    digitSequences.push({ value: digits, index: match.index });
  }
  
  // Match standalone 10-digit sequences (with or without formatting)
  // This handles: 9876543210, 9876-543-210, 9876 543 210, etc.
  const standaloneRegex = /(\d{4}[\s\-]?\d{3}[\s\-]?\d{3}|\d{10})/g;
  while ((match = standaloneRegex.exec(text)) !== null) {
    // Extract just the digits
    const digits = match[1].replace(/[\s\-]/g, '');
    if (digits.length === 10) {
      digitSequences.push({ value: digits, index: match.index });
    }
  }
  
  if (digitSequences.length === 0) return null;
  
  // Remove duplicates (same phone number found by different patterns)
  const uniqueSequences = Array.from(
    new Map(digitSequences.map(seq => [seq.value, seq])).values()
  );
  
  // If multiple phone numbers found, select the longest valid one
  // or the first occurrence if all are same length
  if (uniqueSequences.length > 1) {
    // Sort by length (descending) then by index (ascending)
    uniqueSequences.sort((a, b) => {
      if (b.value.length !== a.value.length) {
        return b.value.length - a.value.length;
      }
      return a.index - b.index;
    });
  }
  
  // Return the first (longest or earliest) 10-digit number
  const selected = uniqueSequences[0];
  if (selected.value.length === 10) {
    return selected.value;
  }
  
  return null;
}

/**
 * Extract appointment date from message text
 * @param text - Normalized message text
 * @returns Date in YYYY-MM-DD format or null
 */
export function extractDate(text: string): string | null {
  if (!text) return null;

  // Import parseDate from date-time-parser
  const { parseDate } = require('./date-time-parser');

  // Pattern 1: "date: 15-03-2026" or "date:15-03-2026"
  let match = text.match(/date\s*:\s*([^\s]+)/i);
  if (match) {
    const dateStr = match[1];
    const result = parseDate(dateStr);
    if (result.success) return result.date;
  }

  // Pattern 2: Look for date patterns in the text
  // DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-MMM-YYYY
  const datePatterns = [
    /\d{1,2}[-/]\d{1,2}[-/]\d{4}/,  // DD-MM-YYYY or DD/MM/YYYY
    /\d{4}[-/]\d{1,2}[-/]\d{1,2}/,  // YYYY-MM-DD
    /\d{1,2}-(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)-\d{4}/i,  // DD-MMM-YYYY
  ];

  for (const pattern of datePatterns) {
    match = text.match(pattern);
    if (match) {
      const dateStr = match[0];
      const result = parseDate(dateStr);
      if (result.success) return result.date;
    }
  }

  return null;
}

/**
 * Extract appointment time from message text
 * @param text - Normalized message text
 * @returns Time in HH:MM format or null
 */
export function extractTime(text: string): string | null {
  if (!text) return null;

  // Import parseTime from date-time-parser
  const { parseTime } = require('./date-time-parser');

  // Pattern 1: "time: 2:30 pm" or "time:2:30 pm"
  let match = text.match(/time\s*:\s*([^\s]+(?:\s+(?:am|pm))?)/i);
  if (match) {
    const timeStr = match[1];
    const result = parseTime(timeStr);
    if (result.success) return result.time;
  }

  // Pattern 2: Look for time patterns in the text
  // HH:MM, H:MM, HH:MM AM/PM, H:MM AM/PM
  const timePatterns = [
    /\d{1,2}:\d{2}\s*(?:am|pm)/i,  // HH:MM AM/PM or H:MM AM/PM
    /\d{1,2}:\d{2}/,                // HH:MM or H:MM
  ];

  for (const pattern of timePatterns) {
    match = text.match(pattern);
    if (match) {
      const timeStr = match[0];
      const result = parseTime(timeStr);
      if (result.success) return result.time;
    }
  }

  return null;
}

/**
 * Normalize WhatsApp message text
 * - Remove extra whitespace and line breaks
 * - Remove emojis and special characters
 * - Convert to lowercase
 * @param message - Raw message text
 * @returns Normalized message text
 */
export function normalizeMessage(message: string): string {
  if (!message) return '';
  
  // Convert to lowercase
  let normalized = message.toLowerCase();
  
  // Remove emojis and special characters, keep alphanumeric, punctuation, and spaces
  // This regex keeps: letters, numbers, common punctuation, and spaces
  normalized = normalized.replace(/[^\w\s\-:.,@+()]/gu, '');
  
  // Replace multiple spaces with single space
  normalized = normalized.replace(/\s+/g, ' ');
  
  // Replace multiple line breaks with single space
  normalized = normalized.replace(/\n+/g, ' ');
  
  // Trim leading and trailing whitespace
  normalized = normalized.trim();
  
  return normalized;
}
