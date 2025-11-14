/**
 * StorageService - Handles persistent data storage using browser localStorage
 * Manages WhatsApp analytics data with proper structure and validation
 */

const STORAGE_KEY = 'supportAnalyticsData';
const STORAGE_VERSION = '1.0';

class StorageService {
  constructor() {
    this.initializeStorage();
  }

  /**
   * Initialize storage with default structure if not exists
   */
  initializeStorage() {
    try {
      const existingData = localStorage.getItem(STORAGE_KEY);
      if (!existingData) {
        const defaultData = {
          version: STORAGE_VERSION,
          uploads: [],
          settings: {
            dateFormat: 'MM/DD/YYYY',
            defaultChannel: 'Connect Shops Support',
            autoSave: true,
            retentionDays: 90
          },
          lastUpdated: new Date().toISOString()
        };
        this.saveData(defaultData);
      }
    } catch (error) {
      console.error('Failed to initialize storage:', error);
      this.clearAllData(); // Reset on error
    }
  }

  /**
   * Save new analytics upload
   * @param {Object} analyticsData - Parsed analytics data from backend
   * @returns {boolean} Success status
   */
  saveUpload(analyticsData) {
    try {
      const data = this.getData();
      
      const uploadRecord = {
        id: this.generateUploadId(),
        uploadDate: new Date().toISOString(),
        channel: analyticsData.channel,
        dateRange: analyticsData.dateRange,
        fileName: analyticsData.meta?.fileName || 'Unknown',
        summary: analyticsData.summary,
        agents: analyticsData.agents,
        issues: analyticsData.issues,
        hourlyDistribution: analyticsData.hourlyDistribution,
        dailyVolume: analyticsData.dailyVolume,
        responseMetrics: analyticsData.responseMetrics,
        messageCount: analyticsData.messages?.length || 0,
        rawData: this.shouldStoreRawData() ? analyticsData.messages : null
      };

      // Add to uploads array
      data.uploads.push(uploadRecord);
      
      // Sort by upload date (newest first)
      data.uploads.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
      
      // Apply retention policy
      this.applyRetentionPolicy(data);
      
      // Update metadata
      data.lastUpdated = new Date().toISOString();
      
      this.saveData(data);
      
      console.log('Upload saved successfully:', uploadRecord.id);
      return true;
    } catch (error) {
      console.error('Failed to save upload:', error);
      return false;
    }
  }

  /**
   * Get all stored uploads
   * @returns {Array} Array of upload records
   */
  getAllUploads() {
    try {
      const data = this.getData();
      return data.uploads || [];
    } catch (error) {
      console.error('Failed to get uploads:', error);
      return [];
    }
  }

  /**
   * Get upload by ID
   * @param {string} uploadId - Upload ID to retrieve
   * @returns {Object|null} Upload record or null if not found
   */
  getUploadById(uploadId) {
    try {
      const uploads = this.getAllUploads();
      return uploads.find(upload => upload.id === uploadId) || null;
    } catch (error) {
      console.error('Failed to get upload by ID:', error);
      return null;
    }
  }

  /**
   * Get uploads by channel
   * @param {string} channel - Channel name to filter by
   * @returns {Array} Filtered upload records
   */
  getUploadsByChannel(channel) {
    try {
      const uploads = this.getAllUploads();
      return uploads.filter(upload => upload.channel === channel);
    } catch (error) {
      console.error('Failed to get uploads by channel:', error);
      return [];
    }
  }

  /**
   * Get uploads within date range
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Array} Filtered upload records
   */
  getUploadsByDateRange(startDate, endDate) {
    try {
      const uploads = this.getAllUploads();
      return uploads.filter(upload => {
        const uploadDate = new Date(upload.uploadDate);
        return uploadDate >= startDate && uploadDate <= endDate;
      });
    } catch (error) {
      console.error('Failed to get uploads by date range:', error);
      return [];
    }
  }

  /**
   * Get recent uploads (last N uploads)
   * @param {number} limit - Number of uploads to return
   * @returns {Array} Recent upload records
   */
  getRecentUploads(limit = 10) {
    try {
      const uploads = this.getAllUploads();
      return uploads.slice(0, limit);
    } catch (error) {
      console.error('Failed to get recent uploads:', error);
      return [];
    }
  }

  /**
   * Delete upload by ID
   * @param {string} uploadId - Upload ID to delete
   * @returns {boolean} Success status
   */
  deleteUpload(uploadId) {
    try {
      const data = this.getData();
      const initialLength = data.uploads.length;
      
      data.uploads = data.uploads.filter(upload => upload.id !== uploadId);
      
      if (data.uploads.length < initialLength) {
        data.lastUpdated = new Date().toISOString();
        this.saveData(data);
        console.log('Upload deleted successfully:', uploadId);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Failed to delete upload:', error);
      return false;
    }
  }

  /**
   * Get aggregated statistics across all uploads
   * @returns {Object} Aggregated statistics
   */
  getAggregatedStats() {
    try {
      const uploads = this.getAllUploads();
      
      if (uploads.length === 0) {
        return this.getEmptyStats();
      }

      const totalRequests = uploads.reduce((sum, upload) => sum + (upload.summary.totalRequests || 0), 0);
      const totalMessages = uploads.reduce((sum, upload) => sum + (upload.messageCount || 0), 0);
      const avgResponseTimes = uploads.map(upload => upload.summary.avgResponseTime || 0).filter(time => time > 0);
      const successRates = uploads.map(upload => upload.summary.successRate || 0);

      // Get unique agents across all uploads
      const allAgents = new Set();
      const agentStats = new Map();
      
      uploads.forEach(upload => {
        upload.agents.forEach(agent => {
          allAgents.add(agent.name);
          
          if (!agentStats.has(agent.name)) {
            agentStats.set(agent.name, {
              name: agent.name,
              totalHandled: 0,
              responseTimes: [],
              resolutions: 0
            });
          }
          
          const stats = agentStats.get(agent.name);
          stats.totalHandled += agent.handled || 0;
          stats.resolutions += agent.resolutions || 0;
          if (agent.avgResponse > 0) {
            stats.responseTimes.push(agent.avgResponse);
          }
        });
      });

      // Aggregate issue types
      const issueStats = new Map();
      uploads.forEach(upload => {
        Object.entries(upload.issues).forEach(([issueType, count]) => {
          const currentCount = issueStats.get(issueType) || 0;
          issueStats.set(issueType, currentCount + count);
        });
      });

      return {
        totalUploads: uploads.length,
        totalRequests,
        totalMessages,
        avgResponseTime: this.average(avgResponseTimes),
        avgSuccessRate: this.average(successRates),
        uniqueAgents: allAgents.size,
        agentPerformance: Array.from(agentStats.values()).map(agent => ({
          name: agent.name,
          totalHandled: agent.totalHandled,
          avgResponseTime: this.average(agent.responseTimes),
          totalResolutions: agent.resolutions
        })),
        issueBreakdown: Object.fromEntries(issueStats),
        dateRange: this.getOverallDateRange(uploads),
        channels: this.getChannelStats(uploads)
      };
    } catch (error) {
      console.error('Failed to get aggregated stats:', error);
      return this.getEmptyStats();
    }
  }

  /**
   * Export data for download
   * @param {string} format - Export format ('json' or 'csv')
   * @returns {string} Exported data string
   */
  exportData(format = 'json') {
    try {
      const data = this.getData();
      
      if (format === 'csv') {
        return this.convertToCSV(data.uploads);
      }
      
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      return null;
    }
  }

  /**
   * Clear all data
   */
  clearAllData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      this.initializeStorage();
      console.log('All data cleared successfully');
    } catch (error) {
      console.error('Failed to clear data:', error);
    }
  }

  /**
   * Get storage size information
   * @returns {Object} Storage size info
   */
  getStorageInfo() {
    try {
      const data = JSON.stringify(this.getData());
      const sizeInBytes = new Blob([data]).size;
      const sizeInKB = Math.round(sizeInBytes / 1024);
      const sizeInMB = Math.round(sizeInKB / 1024 * 100) / 100;

      // Estimate localStorage limit (usually 5-10MB)
      const estimatedLimit = 5 * 1024; // 5MB in KB
      const usagePercentage = Math.round((sizeInKB / estimatedLimit) * 100);

      return {
        sizeInBytes,
        sizeInKB,
        sizeInMB,
        usagePercentage,
        uploadsCount: this.getAllUploads().length
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return { sizeInBytes: 0, sizeInKB: 0, sizeInMB: 0, usagePercentage: 0, uploadsCount: 0 };
    }
  }

  // Private helper methods

  getData() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  }

  saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  generateUploadId() {
    return `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  shouldStoreRawData() {
    const data = this.getData();
    return data?.settings?.autoSave !== false;
  }

  applyRetentionPolicy(data) {
    if (!data.settings.retentionDays) return;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - data.settings.retentionDays);

    data.uploads = data.uploads.filter(upload => 
      new Date(upload.uploadDate) > cutoffDate
    );
  }

  average(arr) {
    if (arr.length === 0) return 0;
    return Math.round((arr.reduce((sum, val) => sum + val, 0) / arr.length) * 100) / 100;
  }

  getEmptyStats() {
    return {
      totalUploads: 0,
      totalRequests: 0,
      totalMessages: 0,
      avgResponseTime: 0,
      avgSuccessRate: 0,
      uniqueAgents: 0,
      agentPerformance: [],
      issueBreakdown: {},
      dateRange: { start: null, end: null },
      channels: {}
    };
  }

  getOverallDateRange(uploads) {
    if (uploads.length === 0) return { start: null, end: null };

    const dates = uploads.flatMap(upload => [
      upload.dateRange?.start,
      upload.dateRange?.end
    ]).filter(date => date).map(date => new Date(date));

    if (dates.length === 0) return { start: null, end: null };

    return {
      start: new Date(Math.min(...dates)).toISOString(),
      end: new Date(Math.max(...dates)).toISOString()
    };
  }

  getChannelStats(uploads) {
    const channelStats = new Map();

    uploads.forEach(upload => {
      const channel = upload.channel;
      if (!channelStats.has(channel)) {
        channelStats.set(channel, {
          name: channel,
          uploadCount: 0,
          totalRequests: 0,
          avgResponseTime: 0,
          responseTimes: []
        });
      }

      const stats = channelStats.get(channel);
      stats.uploadCount++;
      stats.totalRequests += upload.summary.totalRequests || 0;
      if (upload.summary.avgResponseTime > 0) {
        stats.responseTimes.push(upload.summary.avgResponseTime);
      }
    });

    // Calculate averages
    const result = {};
    for (const [channel, stats] of channelStats.entries()) {
      result[channel] = {
        name: stats.name,
        uploadCount: stats.uploadCount,
        totalRequests: stats.totalRequests,
        avgResponseTime: this.average(stats.responseTimes)
      };
    }

    return result;
  }

  convertToCSV(uploads) {
    if (uploads.length === 0) return 'No data available';

    const headers = [
      'Upload Date', 'Channel', 'File Name', 'Total Requests', 
      'Total Messages', 'Success Rate', 'Avg Response Time', 
      'Peak Hour', 'Message Count'
    ];

    const rows = uploads.map(upload => [
      upload.uploadDate,
      upload.channel,
      upload.fileName,
      upload.summary.totalRequests,
      upload.summary.totalMessages,
      upload.summary.successRate,
      upload.summary.avgResponseTime,
      upload.summary.peakHour,
      upload.messageCount
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }
}

// Create singleton instance
const storageService = new StorageService();

export default storageService;