// WhatsApp chat parsing patterns and utilities

// Agent names patterns (case-insensitive)
const AGENT_NAMES = [
  'Jennifer', 'Osward', 'Tee', 'Favour', 'Emmanuel', 'Seun', 'Kemi', 
  'Adaora', 'Chidi', 'Funmi', 'Osas', 'Bisi', 'Tosin', 'Kelechi',
  'GSM', 'gsm.backoffice@exponentbizolution.org',
  'Jennifer Expo AHD', 'Osward Expo AHD', 'Expo AHD',
  'Bruce MTN', 'Admin', '~Admin2'
];

// Message type patterns
const MESSAGE_PATTERNS = {
  pinReset: /pin\s*reset|reset\s*pin|forgot\s*pin|pin\s*change/i,
  simSwap: /sim\s*swap|swap\s*sim|sim\s*replacement/i,
  verification: /verif|kyc|identity|document/i,
  reversal: /revers|refund|transaction\s*fail/i,
  escalation: /escalat|supervisor|manager|senior/i,
  affidavit: /affidavit|sworn\s*statement|declaration/i,
  pictureMismatch: /picture|photo|image|mismatch|unclear/i,
  threshold: /threshold|limit|exceed|maximum/i,
  waiting: /waiting\s*for\s*this\s*message/i,
  greeting: /y'ello|hello|hi|good\s*(morning|afternoon|evening)/i,
  ritm: /RITM\d+/i,
  phoneNumber: /(\+234|0)[789]\d{9}/g,
  timestamp: /\[?(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\]?/i
};

// Status indicators
const STATUS_PATTERNS = {
  resolved: /resolved|completed|done|successful|fixed/i,
  pending: /pending|waiting|processing|in\s*progress/i,
  failed: /failed|unsuccessful|error|problem|issue/i,
  escalated: /escalated|transferred|forwarded/i
};

// Time extraction helpers
const TIME_PATTERNS = {
  // WhatsApp timestamp formats
  whatsappTime: /\[?(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\]?\s*(.+)/,
  // Alternative format: DD/MM/YYYY, HH:MM - Message
  altFormat: /(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2})\s*-\s*(.+)/,
  // Simple timestamp format: DD/MM/YYYY, HH:MM
  simpleTimestamp: /(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2})/,
  // Additional common formats
  bracketFormat: /\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\]/,
  dashFormat: /(\d{1,2}\/\d{1,2}\/\d{2,4})\s*-\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)/,
  // 24-hour format
  time24: /(\d{1,2}):(\d{2})(?::(\d{2}))?/,
  // 12-hour format  
  time12: /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/i
};

// Channel detection patterns
const CHANNEL_PATTERNS = {
  connectShops: /connect\s*shops?\s*support/i,
  tradePartner: /advanced\s*trade\s*partner|trade\s*partner.*help\s*desk/i
};

// Extract phone number from message
function extractPhoneNumber(message) {
  const match = message.match(MESSAGE_PATTERNS.phoneNumber);
  return match ? match[0] : null;
}

// Determine if sender is an agent
function isAgent(senderName) {
  if (!senderName) return false;
  
  const normalizedName = senderName.toLowerCase().trim();
  
  // Check against known agent names
  return AGENT_NAMES.some(agent => 
    normalizedName.includes(agent.toLowerCase()) ||
    normalizedName === agent.toLowerCase()
  );
}

// Classify message type
function classifyMessage(message) {
  const lowerMessage = message.toLowerCase();
  
  for (const [type, pattern] of Object.entries(MESSAGE_PATTERNS)) {
    if (pattern.test(message)) {
      return type;
    }
  }
  
  return 'general';
}

// Determine message status
function getMessageStatus(message) {
  for (const [status, pattern] of Object.entries(STATUS_PATTERNS)) {
    if (pattern.test(message)) {
      return status;
    }
  }
  
  return 'unknown';
}

// Parse timestamp from WhatsApp format
function parseTimestamp(timestampStr) {
  try {
    if (!timestampStr || typeof timestampStr !== 'string') {
      console.warn('Invalid timestamp input:', timestampStr);
      return null;
    }

    // Clean the timestamp string
    const cleanTimestamp = timestampStr.trim();
    
    // Try different timestamp formats
    let match = cleanTimestamp.match(TIME_PATTERNS.simpleTimestamp);
    if (!match) {
      match = cleanTimestamp.match(TIME_PATTERNS.whatsappTime);
    }
    if (!match) {
      match = cleanTimestamp.match(TIME_PATTERNS.altFormat);
    }
    if (!match) {
      match = cleanTimestamp.match(TIME_PATTERNS.bracketFormat);
    }
    if (!match) {
      match = cleanTimestamp.match(TIME_PATTERNS.dashFormat);
    }
    
    if (match) {
      const [, dateStr, timeStr] = match;
      
      // Parse date (DD/MM/YYYY or MM/DD/YYYY)
      const dateParts = dateStr.split('/');
      if (dateParts.length !== 3) {
        console.warn('Invalid date format:', dateStr);
        return null;
      }
      
      let day, month, year;
      
      if (dateParts[2].length === 4) {
        // DD/MM/YYYY or MM/DD/YYYY
        day = parseInt(dateParts[0]);
        month = parseInt(dateParts[1]) - 1; // JS months are 0-indexed
        year = parseInt(dateParts[2]);
      } else {
        // DD/MM/YY or MM/DD/YY
        day = parseInt(dateParts[0]);
        month = parseInt(dateParts[1]) - 1;
        year = 2000 + parseInt(dateParts[2]);
      }
      
      // Validate date components (allow future dates)
      if (isNaN(day) || isNaN(month) || isNaN(year) || 
          day < 1 || day > 31 || month < 0 || month > 11 || year < 1900 || year > 2100) {
        console.warn('Invalid date components:', { day, month, year, original: dateStr });
        return null;
      }
      
      // Parse time
      const timeMatch = timeStr.match(TIME_PATTERNS.time12) || timeStr.match(TIME_PATTERNS.time24);
      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const seconds = timeMatch[3] ? parseInt(timeMatch[3]) : 0;
        const ampm = timeMatch[4];
        
        // Validate time components
        if (isNaN(hours) || isNaN(minutes) || isNaN(seconds) ||
            hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
          console.warn('Invalid time components:', { hours, minutes, seconds, original: timeStr });
          return null;
        }
        
        // Convert to 24-hour format if needed
        if (ampm) {
          if (ampm.toUpperCase() === 'PM' && hours !== 12) {
            hours += 12;
          } else if (ampm.toUpperCase() === 'AM' && hours === 12) {
            hours = 0;
          }
        }
        
        // Create the date object
        const dateObj = new Date(year, month, day, hours, minutes, seconds);
        
        // Validate the created date
        if (isNaN(dateObj.getTime())) {
          console.warn('Invalid Date object created:', { year, month, day, hours, minutes, seconds });
          return null;
        }
        
        return dateObj;
      } else {
        console.warn('Could not parse time from:', timeStr);
        return null;
      }
    }
    
    // Fallback: try common formats
    const fallbackFormats = [
      // Try ISO format
      () => new Date(cleanTimestamp),
      // Try basic parsing
      () => new Date(Date.parse(cleanTimestamp))
    ];
    
    for (const formatFn of fallbackFormats) {
      try {
        const date = formatFn();
        if (date && !isNaN(date.getTime())) {
          return date;
        }
      } catch (e) {
        // Continue to next format
      }
    }
    
    console.warn('Could not parse timestamp with any format:', cleanTimestamp);
    return null;
  } catch (error) {
    console.error('Failed to parse timestamp:', timestampStr, error);
    return null;
  }
}

// Calculate time difference in minutes
function getTimeDifference(timestamp1, timestamp2) {
  if (!timestamp1 || !timestamp2) return null;
  
  const diff = Math.abs(timestamp2.getTime() - timestamp1.getTime());
  return Math.round(diff / (1000 * 60)); // Convert to minutes
}

// Extract hour from timestamp for hourly distribution
function getHour(timestamp) {
  return timestamp ? timestamp.getHours() : null;
}

// Get day of week (0 = Sunday, 6 = Saturday)
function getDayOfWeek(timestamp) {
  return timestamp ? timestamp.getDay() : null;
}

// Format timestamp for display
function formatTimestamp(timestamp) {
  if (!timestamp) return 'Invalid Date';
  
  return timestamp.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

module.exports = {
  AGENT_NAMES,
  MESSAGE_PATTERNS,
  STATUS_PATTERNS,
  TIME_PATTERNS,
  CHANNEL_PATTERNS,
  extractPhoneNumber,
  isAgent,
  classifyMessage,
  getMessageStatus,
  parseTimestamp,
  getTimeDifference,
  getHour,
  getDayOfWeek,
  formatTimestamp
};