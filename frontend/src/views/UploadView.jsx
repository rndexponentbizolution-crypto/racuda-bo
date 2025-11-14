import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  X,
  Loader2,
  Download,
  Info
} from 'lucide-react';

import LoadingSpinner from '../components/LoadingSpinner';
import storageService from '../services/StorageService';

const UploadView = ({ onUploadSuccess, onRefresh }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedChannel, setSelectedChannel] = useState('Connect Shops Support');
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);

  const channels = [
    'Connect Shops Support',
    'Advanced Trade Partner Help Desk',
    'General Support'
  ];

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }

    if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
      toast.error('Please upload a .txt file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast.error('File size must be less than 10MB');
      return;
    }

    await handleUpload(file);
  }, [selectedChannel]);

  const { 
    getRootProps, 
    getInputProps, 
    isDragActive, 
    isDragReject 
  } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt']
    },
    multiple: false,
    maxSize: 10 * 1024 * 1024 // 10MB
  });

  const handleUpload = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);
    setError(null);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('chatFile', file);
      formData.append('channel', selectedChannel);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          const newProgress = prev + Math.random() * 20;
          return newProgress > 90 ? 90 : newProgress;
        });
      }, 200);

      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 60 seconds timeout
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.data.success) {
        const { data: analyticsData, meta } = response.data;
        
        // Save to localStorage
        const saveSuccess = storageService.saveUpload({
          ...analyticsData,
          meta
        });

        if (saveSuccess) {
          setUploadResult({
            success: true,
            data: analyticsData,
            meta,
            fileName: file.name
          });

          toast.success('Chat log uploaded and processed successfully!');
          
          if (onUploadSuccess) {
            onUploadSuccess(analyticsData);
          }
          
          if (onRefresh) {
            onRefresh();
          }
        } else {
          throw new Error('Failed to save analytics data');
        }
      } else {
        throw new Error(response.data.message || 'Upload failed');
      }

    } catch (error) {
      console.error('Upload error:', error);
      
      let errorMessage = 'Failed to upload file';
      
      if (error.response) {
        errorMessage = error.response.data?.message || error.response.data?.error || errorMessage;
      } else if (error.request) {
        errorMessage = 'Unable to connect to server. Please check your connection.';
      } else {
        errorMessage = error.message || errorMessage;
      }

      setError(errorMessage);
      toast.error(errorMessage);
      setUploadResult(null);
    } finally {
      setIsUploading(false);
    }
  };

  const resetUpload = () => {
    setUploadResult(null);
    setError(null);
    setUploadProgress(0);
  };

  const exportResult = () => {
    if (!uploadResult) return;

    const dataStr = JSON.stringify(uploadResult.data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics_${uploadResult.fileName}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    toast.success('Analytics data exported successfully');
  };

  if (uploadResult) {
    return (
      <div className="space-y-6">
        {/* Success Header */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <div className="flex items-center">
              <CheckCircle className="h-6 w-6 text-success-600 mr-3" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Upload Successful
                </h2>
                <p className="text-sm text-gray-600">
                  Chat log processed and saved successfully
                </p>
              </div>
            </div>
            <button
              onClick={resetUpload}
              className="btn btn-secondary"
            >
              Upload Another
            </button>
          </div>
        </div>

        {/* Results Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card">
            <div className="card-body text-center">
              <div className="text-2xl font-bold text-primary-600">
                {uploadResult.data.summary.totalRequests}
              </div>
              <div className="text-sm text-gray-600">Total Requests</div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <div className="text-2xl font-bold text-success-600">
                {uploadResult.data.summary.totalMessages}
              </div>
              <div className="text-sm text-gray-600">Total Messages</div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <div className="text-2xl font-bold text-warning-600">
                {uploadResult.data.summary.avgResponseTime.toFixed(1)}m
              </div>
              <div className="text-sm text-gray-600">Avg Response Time</div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <div className="text-2xl font-bold text-info-600">
                {(uploadResult.data.summary.successRate * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">Success Rate</div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="card">
          <div className="card-body">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Next Steps
            </h3>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="btn btn-primary"
              >
                View Dashboard
              </button>
              
              <button
                onClick={exportResult}
                className="btn btn-secondary flex items-center"
              >
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </button>
              
              <button
                onClick={() => window.location.href = '/history'}
                className="btn btn-secondary"
              >
                View History
              </button>
            </div>
          </div>
        </div>

        {/* Upload Details */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Upload Details</h3>
          </div>
          <div className="card-body">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-600">File Name</dt>
                <dd className="text-sm text-gray-900">{uploadResult.fileName}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Channel</dt>
                <dd className="text-sm text-gray-900">{uploadResult.data.channel}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Processed At</dt>
                <dd className="text-sm text-gray-900">
                  {new Date(uploadResult.meta.processedAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Date Range</dt>
                <dd className="text-sm text-gray-900">
                  {uploadResult.data.dateRange.start ? 
                    `${new Date(uploadResult.data.dateRange.start).toLocaleDateString()} - ${new Date(uploadResult.data.dateRange.end).toLocaleDateString()}` :
                    'No dates found'
                  }
                </dd>
              </div>
            </dl>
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
            Upload WhatsApp Chat Log
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Upload your exported WhatsApp chat file to generate analytics insights
          </p>
        </div>
      </div>

      {/* Channel Selection */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Select Channel</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {channels.map((channel) => (
              <label
                key={channel}
                className={`
                  relative flex cursor-pointer rounded-lg border p-4 transition-colors
                  ${selectedChannel === channel
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-300 hover:bg-gray-50'
                  }
                `}
              >
                <input
                  type="radio"
                  name="channel"
                  value={channel}
                  checked={selectedChannel === channel}
                  onChange={(e) => setSelectedChannel(e.target.value)}
                  className="sr-only"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{channel}</div>
                  <div className="text-sm text-gray-600">
                    {channel === 'Connect Shops Support' && 'General customer support channel'}
                    {channel === 'Advanced Trade Partner Help Desk' && 'Advanced trading support'}
                    {channel === 'General Support' && 'Other support channels'}
                  </div>
                </div>
                {selectedChannel === channel && (
                  <CheckCircle className="h-5 w-5 text-primary-600" />
                )}
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="card">
        <div className="card-body">
          <div
            {...getRootProps()}
            className={`
              upload-zone cursor-pointer
              ${isDragActive ? 'dragover' : ''}
              ${isDragReject ? 'error' : ''}
              ${isUploading ? 'pointer-events-none opacity-50' : ''}
            `}
          >
            <input {...getInputProps()} disabled={isUploading} />
            
            <div className="text-center">
              {isUploading ? (
                <div className="space-y-4">
                  <Loader2 className="mx-auto h-12 w-12 text-primary-600 animate-spin" />
                  <div>
                    <div className="text-lg font-medium text-gray-900">
                      Processing chat log...
                    </div>
                    <div className="text-sm text-gray-600">
                      Parsing messages and generating analytics
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <div className="text-sm text-gray-600">
                    {uploadProgress.toFixed(0)}% complete
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div>
                    <div className="text-lg font-medium text-gray-900">
                      {isDragActive ? 'Drop the file here' : 'Upload WhatsApp chat export'}
                    </div>
                    <div className="text-sm text-gray-600">
                      Drag and drop your .txt file here, or click to browse
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    Supported format: .txt (max 10MB)
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="card border-danger-200 bg-danger-50">
          <div className="card-body">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-danger-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-danger-900">
                  Upload Failed
                </h4>
                <p className="text-sm text-danger-800 mt-1">
                  {error}
                </p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-danger-600 hover:text-danger-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="card border-primary-200 bg-primary-50">
        <div className="card-body">
          <div className="flex items-start">
            <Info className="h-5 w-5 text-primary-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-medium text-primary-900">
                How to export WhatsApp chat
              </h4>
              <div className="text-sm text-primary-800 mt-2 space-y-1">
                <p>1. Open WhatsApp and navigate to the chat you want to analyze</p>
                <p>2. Tap the three dots menu → More → Export chat</p>
                <p>3. Choose "Without Media" option</p>
                <p>4. Save the .txt file and upload it here</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadView;