import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { 
  TrendingUp, 
  Users, 
  MessageSquare, 
  Clock,
  RefreshCw,
  Download,
  Filter,
  Calendar,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react';

// Chart components
import VolumeChart from '../charts/VolumeChart';
import RequestTypeChart from '../charts/RequestTypeChart';
import AgentPerformanceChart from '../charts/AgentPerformanceChart';
import HourlyDistributionChart from '../charts/HourlyDistributionChart';

// Services
import storageService from '../services/StorageService';

const DashboardView = ({ uploads, aggregatedStats, onRefresh }) => {
  const [selectedDateRange, setSelectedDateRange] = useState('all');
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Filter data based on selected filters
  const getFilteredData = () => {
    let filteredUploads = uploads;

    // Filter by channel
    if (selectedChannel !== 'all') {
      filteredUploads = filteredUploads.filter(upload => upload.channel === selectedChannel);
    }

    // Filter by date range
    if (selectedDateRange !== 'all') {
      const now = new Date();
      let startDate;

      switch (selectedDateRange) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'yesterday':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
          const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          filteredUploads = filteredUploads.filter(upload => {
            const uploadDate = new Date(upload.uploadDate);
            return uploadDate >= startDate && uploadDate < endDate;
          });
          return filteredUploads;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        default:
          return filteredUploads;
      }

      if (selectedDateRange !== 'yesterday') {
        filteredUploads = filteredUploads.filter(upload => {
          const uploadDate = new Date(upload.uploadDate);
          return uploadDate >= startDate;
        });
      }
    }

    return filteredUploads;
  };

  const filteredUploads = getFilteredData();

  // Calculate filtered statistics
  const getFilteredStats = () => {
    if (filteredUploads.length === 0) {
      return {
        totalRequests: 0,
        totalMessages: 0,
        avgResponseTime: 0,
        avgSuccessRate: 0,
        uniqueAgents: 0,
        agentPerformance: [],
        issueBreakdown: {},
        dailyVolume: [],
        hourlyDistribution: []
      };
    }

    const totalRequests = filteredUploads.reduce((sum, upload) => sum + (upload.summary.totalRequests || 0), 0);
    const totalMessages = filteredUploads.reduce((sum, upload) => sum + (upload.messageCount || 0), 0);
    const avgResponseTimes = filteredUploads.map(upload => upload.summary.avgResponseTime || 0).filter(time => time > 0);
    const successRates = filteredUploads.map(upload => upload.summary.successRate || 0);

    // Aggregate agent performance
    const agentStats = new Map();
    filteredUploads.forEach(upload => {
      upload.agents.forEach(agent => {
        if (!agentStats.has(agent.name)) {
          agentStats.set(agent.name, {
            name: agent.name,
            handled: 0,
            resolutions: 0,
            responseTimes: []
          });
        }
        
        const stats = agentStats.get(agent.name);
        stats.handled += agent.handled || 0;
        stats.resolutions += agent.resolutions || 0;
        if (agent.avgResponse > 0) {
          stats.responseTimes.push(agent.avgResponse);
        }
      });
    });

    const agentPerformance = Array.from(agentStats.values()).map(agent => ({
      ...agent,
      avgResponseTime: agent.responseTimes.length > 0 
        ? agent.responseTimes.reduce((sum, time) => sum + time, 0) / agent.responseTimes.length 
        : 0
    }));

    // Aggregate issue types
    const issueStats = new Map();
    filteredUploads.forEach(upload => {
      Object.entries(upload.issues).forEach(([issueType, count]) => {
        const currentCount = issueStats.get(issueType) || 0;
        issueStats.set(issueType, currentCount + count);
      });
    });

    // Aggregate daily volume
    const dailyStats = new Map();
    filteredUploads.forEach(upload => {
      upload.dailyVolume.forEach(day => {
        const currentCount = dailyStats.get(day.date) || 0;
        dailyStats.set(day.date, currentCount + day.count);
      });
    });

    const dailyVolume = Array.from(dailyStats.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    // Aggregate hourly distribution
    const hourlyStats = Array(24).fill(0);
    filteredUploads.forEach(upload => {
      upload.hourlyDistribution.forEach(hour => {
        hourlyStats[hour.hour] += hour.count;
      });
    });

    const hourlyDistribution = hourlyStats.map((count, hour) => ({ hour, count }));

    return {
      totalRequests,
      totalMessages,
      avgResponseTime: avgResponseTimes.length > 0 
        ? avgResponseTimes.reduce((sum, time) => sum + time, 0) / avgResponseTimes.length 
        : 0,
      avgSuccessRate: successRates.length > 0 
        ? successRates.reduce((sum, rate) => sum + rate, 0) / successRates.length 
        : 0,
      uniqueAgents: agentStats.size,
      agentPerformance,
      issueBreakdown: Object.fromEntries(issueStats),
      dailyVolume,
      hourlyDistribution
    };
  };

  const filteredStats = getFilteredStats();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        await onRefresh();
      }
      toast.success('Dashboard refreshed successfully');
    } catch (error) {
      toast.error('Failed to refresh dashboard');
    } finally {
      setIsRefreshing(false);
    }
  };

  const exportData = () => {
    try {
      const exportData = {
        filters: {
          dateRange: selectedDateRange,
          channel: selectedChannel,
          exportedAt: new Date().toISOString()
        },
        statistics: filteredStats,
        uploads: filteredUploads.length
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `dashboard_export_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success('Dashboard data exported successfully');
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  // Get available channels for filter
  const availableChannels = [...new Set(uploads.map(upload => upload.channel))];

  if (uploads.length === 0) {
    return (
      <div className="space-y-6">
        {/* Empty State */}
        <div className="card">
          <div className="card-body text-center py-12">
            <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Analytics Data Available
            </h3>
            <p className="text-gray-600 mb-6">
              Upload your first WhatsApp chat log to start seeing analytics insights.
            </p>
            <button
              onClick={() => window.location.href = '/upload'}
              className="btn btn-primary"
            >
              Upload Chat Log
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Analytics Dashboard
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              WhatsApp support analytics and performance insights
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="btn btn-secondary flex items-center"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={exportData}
              className="btn btn-primary flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filters:</span>
            </div>
            
            {/* Date Range Filter */}
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="select text-sm"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">Last 7 Days</option>
                <option value="month">This Month</option>
              </select>
            </div>

            {/* Channel Filter */}
            {availableChannels.length > 1 && (
              <div className="flex items-center space-x-2">
                <MessageSquare className="h-4 w-4 text-gray-500" />
                <select
                  value={selectedChannel}
                  onChange={(e) => setSelectedChannel(e.target.value)}
                  className="select text-sm"
                >
                  <option value="all">All Channels</option>
                  {availableChannels.map(channel => (
                    <option key={channel} value={channel}>{channel}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Active filters indicator */}
            {(selectedDateRange !== 'all' || selectedChannel !== 'all') && (
              <div className="flex items-center text-sm text-primary-600">
                <span className="bg-primary-100 px-2 py-1 rounded-full">
                  {filteredUploads.length} of {uploads.length} uploads
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Requests
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredStats.totalRequests.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MessageSquare className="h-8 w-8 text-success-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Messages
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredStats.totalMessages.toLocaleString()}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-8 w-8 text-warning-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Avg Response Time
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredStats.avgResponseTime.toFixed(1)}m
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-info-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Agents
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredStats.uniqueAgents}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="card">
        <div className="card-header border-b-0">
          <nav className="flex space-x-8">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'agents', label: 'Agent Performance', icon: Users },
              { id: 'issues', label: 'Issue Types', icon: PieChart },
              { id: 'activity', label: 'Activity Patterns', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${activeTab === tab.id
                      ? 'bg-primary-100 text-primary-700 border-b-2 border-primary-600'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                    }
                  `}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Message Volume</h3>
              </div>
              <div className="card-body">
                <VolumeChart data={filteredStats.dailyVolume} />
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-medium text-gray-900">Success Rate</h3>
              </div>
              <div className="card-body text-center py-8">
                <div className="text-4xl font-bold text-success-600 mb-2">
                  {(filteredStats.avgSuccessRate * 100).toFixed(1)}%
                </div>
                <div className="text-gray-600">Average success rate</div>
                <div className="mt-4 w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-success-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${filteredStats.avgSuccessRate * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Agent Performance</h3>
            </div>
            <div className="card-body">
              <AgentPerformanceChart data={filteredStats.agentPerformance} />
            </div>
          </div>
        )}

        {activeTab === 'issues' && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Issue Types</h3>
            </div>
            <div className="card-body">
              <RequestTypeChart data={filteredStats.issueBreakdown} />
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Activity Patterns</h3>
            </div>
            <div className="card-body">
              <HourlyDistributionChart data={filteredStats.hourlyDistribution} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardView;