import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { 
  History, 
  Trash2, 
  Download, 
  Eye, 
  Filter,
  Calendar,
  Search,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const HistoryView = ({ uploads, onDelete, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('uploadDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterChannel, setFilterChannel] = useState('all');
  const [expandedUpload, setExpandedUpload] = useState(null);

  // Filter and sort uploads
  const getFilteredAndSortedUploads = () => {
    let filtered = uploads;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(upload => 
        upload.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        upload.channel.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply channel filter
    if (filterChannel !== 'all') {
      filtered = filtered.filter(upload => upload.channel === filterChannel);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case 'uploadDate':
          aValue = new Date(a.uploadDate);
          bValue = new Date(b.uploadDate);
          break;
        case 'fileName':
          aValue = a.fileName.toLowerCase();
          bValue = b.fileName.toLowerCase();
          break;
        case 'channel':
          aValue = a.channel.toLowerCase();
          bValue = b.channel.toLowerCase();
          break;
        case 'totalRequests':
          aValue = a.summary.totalRequests || 0;
          bValue = b.summary.totalRequests || 0;
          break;
        case 'successRate':
          aValue = a.summary.successRate || 0;
          bValue = b.summary.successRate || 0;
          break;
        default:
          aValue = new Date(a.uploadDate);
          bValue = new Date(b.uploadDate);
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return filtered;
  };

  const filteredUploads = getFilteredAndSortedUploads();
  const availableChannels = [...new Set(uploads.map(upload => upload.channel))];

  const handleDelete = async (uploadId, fileName) => {
    if (window.confirm(`Are you sure you want to delete "${fileName}"? This action cannot be undone.`)) {
      const success = onDelete(uploadId);
      if (success) {
        toast.success('Upload deleted successfully');
        if (expandedUpload === uploadId) {
          setExpandedUpload(null);
        }
      } else {
        toast.error('Failed to delete upload');
      }
    }
  };

  const exportUpload = (upload) => {
    try {
      const dataStr = JSON.stringify(upload, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${upload.fileName.replace('.txt', '')}_analytics.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success('Upload data exported successfully');
    } catch (error) {
      toast.error('Failed to export upload data');
    }
  };

  const toggleExpanded = (uploadId) => {
    setExpandedUpload(expandedUpload === uploadId ? null : uploadId);
  };

  const getSortIcon = (column) => {
    if (sortBy !== column) return null;
    return sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  if (uploads.length === 0) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <History className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Upload History
            </h3>
            <p className="text-gray-600 mb-6">
              Upload your first WhatsApp chat log to see it appear here.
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
        <div className="card-header">
          <h2 className="text-xl font-semibold text-gray-900">
            Upload History
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            View and manage your uploaded WhatsApp chat logs
          </p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search uploads..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 w-full sm:w-64"
              />
            </div>

            {/* Filters */}
            <div className="flex items-center space-x-4">
              {/* Channel Filter */}
              {availableChannels.length > 1 && (
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-gray-500" />
                  <select
                    value={filterChannel}
                    onChange={(e) => setFilterChannel(e.target.value)}
                    className="select"
                  >
                    <option value="all">All Channels</option>
                    {availableChannels.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Results count */}
              <span className="text-sm text-gray-600">
                {filteredUploads.length} of {uploads.length} uploads
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Uploads Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th 
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('fileName')}
                >
                  <div className="flex items-center">
                    File Name
                    {getSortIcon('fileName')}
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('channel')}
                >
                  <div className="flex items-center">
                    Channel
                    {getSortIcon('channel')}
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('uploadDate')}
                >
                  <div className="flex items-center">
                    Upload Date
                    {getSortIcon('uploadDate')}
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('totalRequests')}
                >
                  <div className="flex items-center">
                    Requests
                    {getSortIcon('totalRequests')}
                  </div>
                </th>
                <th 
                  className="cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('successRate')}
                >
                  <div className="flex items-center">
                    Success Rate
                    {getSortIcon('successRate')}
                  </div>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredUploads.map((upload) => (
                <React.Fragment key={upload.id}>
                  <tr className="hover:bg-gray-50">
                    <td className="font-medium">
                      <div className="flex items-center">
                        <button
                          onClick={() => toggleExpanded(upload.id)}
                          className="mr-2 p-1 hover:bg-gray-200 rounded"
                        >
                          {expandedUpload === upload.id ? 
                            <ChevronUp className="h-4 w-4" /> : 
                            <ChevronDown className="h-4 w-4" />
                          }
                        </button>
                        <span className="truncate max-w-xs" title={upload.fileName}>
                          {upload.fileName}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="status-info">
                        {upload.channel}
                      </span>
                    </td>
                    <td>
                      <div>
                        <div className="text-sm">
                          {new Date(upload.uploadDate).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(upload.uploadDate).toLocaleTimeString()}
                        </div>
                      </div>
                    </td>
                    <td>{(upload.summary.totalRequests || 0).toLocaleString()}</td>
                    <td>
                      <span className={`status-${
                        (upload.summary.successRate || 0) >= 0.8 ? 'success' :
                        (upload.summary.successRate || 0) >= 0.6 ? 'warning' : 'danger'
                      }`}>
                        {((upload.summary.successRate || 0) * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => toggleExpanded(upload.id)}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => exportUpload(upload)}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded"
                          title="Export Data"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(upload.id, upload.fileName)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  
                  {/* Expanded Details */}
                  {expandedUpload === upload.id && (
                    <tr>
                      <td colSpan="6" className="bg-gray-50 p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                          {/* Summary Stats */}
                          <div className="space-y-4">
                            <h4 className="font-medium text-gray-900">Summary</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Total Messages:</span>
                                <span className="font-medium">{upload.messageCount.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Avg Response:</span>
                                <span className="font-medium">{upload.summary.avgResponseTime.toFixed(1)}m</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Peak Hour:</span>
                                <span className="font-medium">{upload.summary.peakHour}:00</span>
                              </div>
                            </div>
                          </div>

                          {/* Top Agents */}
                          <div className="space-y-4">
                            <h4 className="font-medium text-gray-900">Top Agents</h4>
                            <div className="space-y-2">
                              {upload.agents.slice(0, 3).map((agent, index) => (
                                <div key={agent.name} className="flex justify-between text-sm">
                                  <span className="text-gray-600">{agent.name}:</span>
                                  <span className="font-medium">{agent.handled}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Top Issues */}
                          <div className="space-y-4">
                            <h4 className="font-medium text-gray-900">Top Issues</h4>
                            <div className="space-y-2">
                              {Object.entries(upload.issues)
                                .sort((a, b) => b[1] - a[1])
                                .slice(0, 3)
                                .map(([issue, count]) => (
                                  <div key={issue} className="flex justify-between text-sm">
                                    <span className="text-gray-600 capitalize">
                                      {issue.replace(/([A-Z])/g, ' $1').trim()}:
                                    </span>
                                    <span className="font-medium">{count}</span>
                                  </div>
                                ))}
                            </div>
                          </div>

                          {/* Date Range */}
                          <div className="space-y-4">
                            <h4 className="font-medium text-gray-900">Date Range</h4>
                            <div className="space-y-2 text-sm">
                              {upload.dateRange.start ? (
                                <>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Start:</span>
                                    <span className="font-medium">
                                      {new Date(upload.dateRange.start).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">End:</span>
                                    <span className="font-medium">
                                      {new Date(upload.dateRange.end).toLocaleDateString()}
                                    </span>
                                  </div>
                                </>
                              ) : (
                                <span className="text-gray-500">No dates found</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUploads.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            {searchTerm || filterChannel !== 'all' ? 
              'No uploads match your filters' : 
              'No uploads found'
            }
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryView;