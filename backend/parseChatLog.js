const {
  AGENT_NAMES,
  MESSAGE_PATTERNS,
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
} = require('./utils/patterns');

/**
 * Parse WhatsApp chat export text into structured analytics data
 * @param {string} chatText - Raw WhatsApp chat export text
 * @param {string} channel - Channel name (Connect Shops Support / Advanced Trade Partner Help Desk)
 * @returns {Object} Structured analytics data
 */
async function parseWhatsAppChat(chatText, channel = 'Unknown Channel') {
  try {
    console.log('Starting chat parsing...');
    
    // Split chat into lines and filter out empty lines
    const lines = chatText.split('\n').filter(line => line.trim());
    
    if (lines.length === 0) {
      throw new Error('No content found in chat file');
    }

    console.log(`Processing ${lines.length} lines...`);
    
    // Show a sample of the first few lines for debugging
    console.log('Sample lines:');
    lines.slice(0, 5).forEach((line, index) => {
      console.log(`Line ${index + 1}: ${line.substring(0, 100)}...`);
    });

    const messages = [];
    const conversations = new Map(); // Track conversations by phone number
    const agents = new Map(); // Track agent performance
    const issueTypes = new Map(); // Track issue type frequency
    
    let currentDate = null;
    let lineNumber = 0;

    let currentMessage = null;
    
    for (const line of lines) {
      lineNumber++;
      
      try {
        // Check if this line starts with a timestamp (new message)
        const hasTimestamp = line.match(/^\d{1,2}\/\d{1,2}\/\d{4},\s*\d{1,2}:\d{2}\s*-/);
        
        if (hasTimestamp) {
          // Save previous message if exists
          if (currentMessage) {
            messages.push(currentMessage);
            updateConversationTracking(currentMessage, conversations);
            updateAgentTracking(currentMessage, agents);
            updateIssueTypeTracking(currentMessage, issueTypes);
          }
          
          // Parse new message
          currentMessage = parseMessage(line, lineNumber);
          if (currentMessage && currentMessage.timestamp) {
            currentDate = currentMessage.timestamp;
          }
        } else {
          // This is a continuation line
          if (currentMessage && line.trim()) {
            // Append to current message
            currentMessage.message += '\n' + line.trim();
            currentMessage.wordCount = currentMessage.message.split(/\s+/).length;
            
            // Re-classify with updated message content
            currentMessage.messageType = classifyMessage(currentMessage.message);
            currentMessage.status = getMessageStatus(currentMessage.message);
            currentMessage.hasGreeting = MESSAGE_PATTERNS.greeting.test(currentMessage.message);
            currentMessage.hasWaiting = MESSAGE_PATTERNS.waiting.test(currentMessage.message);
            currentMessage.hasEscalation = MESSAGE_PATTERNS.escalation.test(currentMessage.message);
            currentMessage.hasRITM = MESSAGE_PATTERNS.ritm.test(currentMessage.message);
          }
        }
      } catch (lineError) {
        console.warn(`Error parsing line ${lineNumber}: ${lineError.message}`);
        continue;
      }
    }
    
    // Don't forget the last message
    if (currentMessage) {
      messages.push(currentMessage);
      updateConversationTracking(currentMessage, conversations);
      updateAgentTracking(currentMessage, agents);
      updateIssueTypeTracking(currentMessage, issueTypes);
    }

    console.log(`Parsed ${messages.length} messages successfully`);

    // Calculate response times and analytics
    const analytics = calculateAnalytics(messages, conversations, agents, issueTypes);

    // Determine channel if not specified
    const detectedChannel = detectChannel(chatText) || channel;

    return {
      channel: detectedChannel,
      parsedAt: new Date().toISOString(),
      dateRange: getDateRange(messages),
      messages,
      summary: analytics.summary,
      agents: analytics.agents,
      issues: analytics.issues,
      hourlyDistribution: analytics.hourlyDistribution,
      dailyVolume: analytics.dailyVolume,
      responseMetrics: analytics.responseMetrics
    };

  } catch (error) {
    console.error('Chat parsing failed:', error);
    throw new Error(`Failed to parse chat: ${error.message}`);
  }
}

/**
 * Parse individual message line
 * @param {string} line - Single line from chat
 * @param {number} lineNumber - Line number for debugging
 * @returns {Object|null} Parsed message data or null if invalid
 */
function parseMessage(line, lineNumber) {
  const trimmedLine = line.trim();
  if (!trimmedLine) return null;

  // Skip system messages and export headers
  if (trimmedLine.includes('Messages and calls are end-to-end encrypted') ||
      trimmedLine.includes('Messages to this chat and calls are now secured') ||
      trimmedLine.includes('This message was deleted') ||
      trimmedLine.includes('<Media omitted>') ||
      trimmedLine.startsWith('Missed voice call') ||
      trimmedLine.startsWith('Missed video call') ||
      trimmedLine.includes('created group') ||
      trimmedLine.includes('changed the group description') ||
      trimmedLine.includes('added') ||
      trimmedLine.includes('left') ||
      trimmedLine.includes('removed') ||
      trimmedLine.includes('You were added')) {
    return null;
  }

  // Try multiple WhatsApp timestamp formats based on your actual data
  let match = null;
  let timestampStr = '';
  let sender = '';
  let message = '';

  // Primary format from your files: DD/MM/YYYY, HH:MM - Sender: Message
  match = trimmedLine.match(/^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2})\s*-\s*([^:]+):\s*(.+)$/);
  if (match) {
    const [, dateStr, timeStr, senderStr, messageStr] = match;
    timestampStr = `${dateStr}, ${timeStr}`;
    sender = senderStr.trim();
    message = messageStr.trim();
    console.log(`✓ Parsed line ${lineNumber}: ${sender} at ${timestampStr}`);
  }

  // Alternative format: DD/MM/YYYY, HH:MM - Message (no sender)
  if (!match) {
    match = trimmedLine.match(/^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2})\s*-\s*(.+)$/);
    if (match) {
      const [, dateStr, timeStr, messageStr] = match;
      timestampStr = `${dateStr}, ${timeStr}`;
      sender = 'System';
      message = messageStr.trim();
    }
  }

  // Format with brackets: [DD/MM/YYYY, HH:MM:SS] Sender: Message
  if (!match) {
    match = trimmedLine.match(/^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s*(.+)$/);
    if (match) {
      const [, dateStr, timeStr, senderStr, messageStr] = match;
      timestampStr = `${dateStr}, ${timeStr}`;
      sender = senderStr.trim();
      message = messageStr.trim();
    }
  }

  // Handle lines that are just phone numbers or continuation lines
  if (!match) {
    // Check if this is just a phone number line or empty message
    if (trimmedLine.match(/^\+?\d+$/) || trimmedLine.length < 5) {
      return null;
    }
    
    // Check if it's a continuation line (no timestamp)
    if (!trimmedLine.match(/^\d{1,2}\/\d{1,2}\/\d{4}/)) {
      return null;
    }
  }

  if (!match) {
    // Could be a continuation of previous message or invalid format
    console.log(`Could not parse line ${lineNumber}: ${trimmedLine.substring(0, 100)}...`);
    return null;
  }

  const timestamp = parseTimestamp(timestampStr);
  return createMessageObject(timestamp, sender, message, lineNumber);
}

/**
 * Create structured message object
 */
function createMessageObject(timestamp, sender, message, lineNumber) {
  const trimmedSender = sender.trim();
  const trimmedMessage = message.trim();
  
  // If timestamp parsing failed, skip this message
  if (!timestamp) {
    console.warn(`Skipping message at line ${lineNumber} due to invalid timestamp`);
    return null;
  }
  
  return {
    id: `msg_${lineNumber}_${Date.now()}`,
    lineNumber,
    timestamp,
    formattedTime: formatTimestamp(timestamp),
    sender: trimmedSender,
    message: trimmedMessage,
    isAgent: isAgent(trimmedSender),
    phoneNumber: extractPhoneNumber(trimmedMessage),
    messageType: classifyMessage(trimmedMessage),
    status: getMessageStatus(trimmedMessage),
    hour: getHour(timestamp),
    dayOfWeek: getDayOfWeek(timestamp),
    wordCount: trimmedMessage.split(/\s+/).length,
    hasGreeting: MESSAGE_PATTERNS.greeting.test(trimmedMessage),
    hasWaiting: MESSAGE_PATTERNS.waiting.test(trimmedMessage),
    hasEscalation: MESSAGE_PATTERNS.escalation.test(trimmedMessage),
    hasRITM: MESSAGE_PATTERNS.ritm.test(trimmedMessage)
  };
}

/**
 * Update conversation tracking
 */
function updateConversationTracking(messageData, conversations) {
  const phoneNumber = messageData.phoneNumber;
  if (!phoneNumber) return;

  if (!conversations.has(phoneNumber)) {
    conversations.set(phoneNumber, {
      phoneNumber,
      messages: [],
      startTime: messageData.timestamp,
      lastUpdate: messageData.timestamp,
      agents: new Set(),
      issueTypes: new Set(),
      status: 'active'
    });
  }

  const conversation = conversations.get(phoneNumber);
  conversation.messages.push(messageData);
  conversation.lastUpdate = messageData.timestamp;
  
  if (messageData.isAgent) {
    conversation.agents.add(messageData.sender);
  }
  
  if (messageData.messageType !== 'general') {
    conversation.issueTypes.add(messageData.messageType);
  }

  if (messageData.status === 'resolved') {
    conversation.status = 'resolved';
  }
}

/**
 * Update agent performance tracking
 */
function updateAgentTracking(messageData, agents) {
  if (!messageData.isAgent) return;

  const agentName = messageData.sender;
  
  if (!agents.has(agentName)) {
    agents.set(agentName, {
      name: agentName,
      messageCount: 0,
      firstMessageTime: messageData.timestamp,
      lastMessageTime: messageData.timestamp,
      responseTimes: [],
      issueTypes: new Map(),
      resolutionCount: 0,
      escalationCount: 0
    });
  }

  const agent = agents.get(agentName);
  agent.messageCount++;
  agent.lastMessageTime = messageData.timestamp;

  // Track issue types handled
  if (messageData.messageType !== 'general') {
    const currentCount = agent.issueTypes.get(messageData.messageType) || 0;
    agent.issueTypes.set(messageData.messageType, currentCount + 1);
  }

  // Track resolutions and escalations
  if (messageData.status === 'resolved') {
    agent.resolutionCount++;
  }
  
  if (messageData.hasEscalation) {
    agent.escalationCount++;
  }
}

/**
 * Update issue type tracking
 */
function updateIssueTypeTracking(messageData, issueTypes) {
  const type = messageData.messageType;
  if (type === 'general') return;

  const currentCount = issueTypes.get(type) || 0;
  issueTypes.set(type, currentCount + 1);
}

/**
 * Calculate comprehensive analytics
 */
function calculateAnalytics(messages, conversations, agents, issueTypes) {
  const totalMessages = messages.length;
  const customerMessages = messages.filter(m => !m.isAgent);
  const agentMessages = messages.filter(m => m.isAgent);
  
  // Calculate response times
  const responseMetrics = calculateResponseTimes(messages, conversations);
  
  // Summary metrics
  const summary = {
    totalRequests: conversations.size,
    totalMessages,
    customerMessages: customerMessages.length,
    agentMessages: agentMessages.length,
    avgResponseTime: responseMetrics.avgFirstResponse,
    avgResolutionTime: responseMetrics.avgResolution,
    successRate: calculateSuccessRate(conversations),
    escalationRate: calculateEscalationRate(messages),
    peakHour: findPeakHour(messages)
  };

  // Agent performance summary
  const agentSummary = Array.from(agents.values()).map(agent => ({
    name: agent.name,
    handled: agent.messageCount,
    avgResponse: calculateAgentAvgResponse(agent),
    resolutions: agent.resolutionCount,
    escalations: agent.escalationCount,
    issueTypes: Object.fromEntries(agent.issueTypes)
  }));

  // Issue breakdown
  const issueSummary = Object.fromEntries(issueTypes);

  // Hourly distribution
  const hourlyDistribution = calculateHourlyDistribution(messages);

  // Daily volume
  const dailyVolume = calculateDailyVolume(messages);

  return {
    summary,
    agents: agentSummary,
    issues: issueSummary,
    hourlyDistribution,
    dailyVolume,
    responseMetrics
  };
}

/**
 * Calculate response times across conversations
 */
function calculateResponseTimes(messages, conversations) {
  const firstResponseTimes = [];
  const resolutionTimes = [];

  for (const conversation of conversations.values()) {
    const convMessages = conversation.messages.sort((a, b) => 
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    // Find first customer message and first agent response
    const firstCustomerMsg = convMessages.find(m => !m.isAgent);
    const firstAgentMsg = convMessages.find(m => m.isAgent);

    if (firstCustomerMsg && firstAgentMsg && firstAgentMsg.timestamp > firstCustomerMsg.timestamp) {
      const responseTime = getTimeDifference(firstCustomerMsg.timestamp, firstAgentMsg.timestamp);
      if (responseTime !== null && responseTime > 0 && responseTime < 1440) { // Less than 24 hours
        firstResponseTimes.push(responseTime);
      }
    }

    // Calculate resolution time if conversation is resolved
    if (conversation.status === 'resolved') {
      const resolutionTime = getTimeDifference(conversation.startTime, conversation.lastUpdate);
      if (resolutionTime !== null && resolutionTime > 0) {
        resolutionTimes.push(resolutionTime);
      }
    }
  }

  return {
    avgFirstResponse: average(firstResponseTimes),
    medianFirstResponse: median(firstResponseTimes),
    avgResolution: average(resolutionTimes),
    medianResolution: median(resolutionTimes),
    totalResponseSamples: firstResponseTimes.length,
    totalResolutionSamples: resolutionTimes.length
  };
}

/**
 * Calculate success rate based on resolved conversations
 */
function calculateSuccessRate(conversations) {
  const total = conversations.size;
  if (total === 0) return 0;

  const resolved = Array.from(conversations.values()).filter(c => c.status === 'resolved').length;
  return Math.round((resolved / total) * 100) / 100;
}

/**
 * Calculate escalation rate
 */
function calculateEscalationRate(messages) {
  const total = messages.length;
  if (total === 0) return 0;

  const escalations = messages.filter(m => m.hasEscalation).length;
  return Math.round((escalations / total) * 100) / 100;
}

/**
 * Find peak hour based on message volume
 */
function findPeakHour(messages) {
  const hourCounts = new Map();
  
  messages.forEach(m => {
    if (m.hour !== null) {
      const count = hourCounts.get(m.hour) || 0;
      hourCounts.set(m.hour, count + 1);
    }
  });

  let maxHour = 0;
  let maxCount = 0;
  
  for (const [hour, count] of hourCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      maxHour = hour;
    }
  }

  return maxHour;
}

/**
 * Calculate hourly distribution of messages
 */
function calculateHourlyDistribution(messages) {
  const hours = Array(24).fill(0);
  
  messages.forEach(m => {
    if (m.hour !== null && m.hour >= 0 && m.hour <= 23) {
      hours[m.hour]++;
    }
  });

  return hours.map((count, hour) => ({ hour, count }));
}

/**
 * Calculate daily volume
 */
function calculateDailyVolume(messages) {
  const dailyCounts = new Map();

  messages.forEach(m => {
    if (m.timestamp) {
      const dateKey = m.timestamp.toISOString().split('T')[0];
      const count = dailyCounts.get(dateKey) || 0;
      dailyCounts.set(dateKey, count + 1);
    }
  });

  return Array.from(dailyCounts.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

/**
 * Calculate agent average response time
 */
function calculateAgentAvgResponse(agent) {
  if (agent.responseTimes.length === 0) return 0;
  return average(agent.responseTimes);
}

/**
 * Detect channel from chat content
 */
function detectChannel(chatText) {
  const lowerText = chatText.toLowerCase();
  
  if (CHANNEL_PATTERNS.connectShops.test(lowerText)) {
    return 'Connect Shops Support';
  }
  
  if (CHANNEL_PATTERNS.tradePartner.test(lowerText)) {
    return 'Advanced Trade Partner Help Desk';
  }
  
  return null;
}

/**
 * Get date range from messages
 */
function getDateRange(messages) {
  const timestamps = messages
    .map(m => m.timestamp)
    .filter(t => t !== null)
    .sort((a, b) => a - b);

  if (timestamps.length === 0) {
    return { start: null, end: null };
  }

  return {
    start: timestamps[0].toISOString(),
    end: timestamps[timestamps.length - 1].toISOString()
  };
}

// Utility functions
function average(arr) {
  if (arr.length === 0) return 0;
  return Math.round((arr.reduce((sum, val) => sum + val, 0) / arr.length) * 100) / 100;
}

function median(arr) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

module.exports = {
  parseWhatsAppChat
};