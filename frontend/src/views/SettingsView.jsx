import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { 
  Settings, 
  Trash2, 
  Download, 
  Upload,
  HardDrive,
  Database,
  AlertTriangle,
  Info,
  Save
} from 'lucide-react';

import storageService from '../services/StorageService';

const SettingsView = ({ onClearData, storageInfo }) => {
  const [settings, setSettings] = useState({
    dateFormat: 'MM/DD/YYYY',
    defaultChannel: 'Connect Shops Support',
    autoSave: true,
    retentionDays: 90
  });

  const handleSaveSettings = () => {
    // In a real app, this would save to localStorage or backend
    toast.success('Settings saved successfully');
  };

  const handleClearData = () => {
    if (window.confirm(
      'Are you sure you want to clear all data? This will delete all uploaded chat logs and analytics data. This action cannot be undone.'
    )) {
      onClearData();
      toast.success('All data cleared successfully');
    }
  };

  const handleExportAllData = () => {
    try {
      const exportData = storageService.exportData('json');
      const dataBlob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `whatsapp_analytics_backup_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success('All data exported successfully');
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  const handleImportData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        // In a real app, this would validate and import the data
        console.log('Imported data:', importedData);
        toast.success('Data imported successfully');
      } catch (error) {
        toast.error('Failed to import data - invalid file format');
      }
    };
    reader.readAsText(file);
  };

  const getStorageUsageColor = () => {
    if (storageInfo.usagePercentage >= 80) return 'bg-danger-600';
    if (storageInfo.usagePercentage >= 60) return 'bg-warning-600';
    return 'bg-success-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-xl font-semibold text-gray-900">
            Settings
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Configure your WhatsApp Analytics dashboard preferences
          </p>
        </div>
      </div>

      {/* General Settings */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">General Settings</h3>
        </div>
        <div className="card-body space-y-6">
          {/* Date Format */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Format
            </label>
            <select
              value={settings.dateFormat}
              onChange={(e) => setSettings(prev => ({ ...prev, dateFormat: e.target.value }))}
              className="select w-full sm:w-auto"
            >
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          {/* Default Channel */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Default Channel
            </label>
            <select
              value={settings.defaultChannel}
              onChange={(e) => setSettings(prev => ({ ...prev, defaultChannel: e.target.value }))}
              className="select w-full sm:w-auto"
            >
              <option value="Connect Shops Support">Connect Shops Support</option>
              <option value="Advanced Trade Partner Help Desk">Advanced Trade Partner Help Desk</option>
              <option value="General Support">General Support</option>
            </select>
          </div>

          {/* Auto Save */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="autoSave"
              checked={settings.autoSave}
              onChange={(e) => setSettings(prev => ({ ...prev, autoSave: e.target.checked }))}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="autoSave" className="ml-2 block text-sm text-gray-900">
              Automatically save uploaded data
            </label>
          </div>

          {/* Data Retention */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data Retention (days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={settings.retentionDays}
              onChange={(e) => setSettings(prev => ({ ...prev, retentionDays: parseInt(e.target.value) }))}
              className="input w-full sm:w-32"
            />
            <p className="text-xs text-gray-500 mt-1">
              Automatically delete uploads older than this many days
            </p>
          </div>

          {/* Save Button */}
          <div className="pt-4">
            <button
              onClick={handleSaveSettings}
              className="btn btn-primary flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </button>
          </div>
        </div>
      </div>

      {/* Storage Information */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Storage Information</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <HardDrive className="mx-auto h-8 w-8 text-gray-400 mb-2" />
              <div className="text-2xl font-bold text-gray-900">
                {storageInfo.sizeInKB.toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">KB Used</div>
            </div>

            <div className="text-center">
              <Database className="mx-auto h-8 w-8 text-gray-400 mb-2" />
              <div className="text-2xl font-bold text-gray-900">
                {storageInfo.uploadsCount}
              </div>
              <div className="text-sm text-gray-600">Uploads Stored</div>
            </div>

            <div className="text-center">
              <div className="mx-auto h-8 w-8 mb-2 flex items-center justify-center">
                <div className="text-lg font-bold text-primary-600">
                  {storageInfo.usagePercentage}%
                </div>
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {storageInfo.sizeInMB.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">MB Total</div>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-2">
                <div className="w-16 h-16 relative">
                  <div className="w-full h-full bg-gray-200 rounded-full"></div>
                  <div 
                    className={`absolute top-0 left-0 w-full h-full ${getStorageUsageColor()} rounded-full`}
                    style={{
                      clipPath: `polygon(50% 50%, 50% 0%, ${50 + Math.cos((storageInfo.usagePercentage / 100) * 2 * Math.PI - Math.PI / 2) * 50}% ${50 + Math.sin((storageInfo.usagePercentage / 100) * 2 * Math.PI - Math.PI / 2) * 50}%, 50% 50%)`
                    }}
                  ></div>
                </div>
              </div>
              <div className="text-sm text-gray-600">Storage Usage</div>
            </div>
          </div>

          {/* Storage Usage Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Storage Usage</span>
              <span>{storageInfo.usagePercentage}% of estimated limit</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className={`h-3 rounded-full transition-all duration-500 ${getStorageUsageColor()}`}
                style={{ width: `${Math.min(storageInfo.usagePercentage, 100)}%` }}
              />
            </div>
            {storageInfo.usagePercentage >= 80 && (
              <div className="flex items-center mt-2 text-sm text-warning-700">
                <AlertTriangle className="h-4 w-4 mr-1" />
                <span>Storage is running low. Consider deleting old uploads.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Data Management</h3>
        </div>
        <div className="card-body space-y-6">
          {/* Export All Data */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-2">Export All Data</h4>
            <p className="text-sm text-gray-600 mb-4">
              Download a complete backup of all your uploaded chat logs and analytics data.
            </p>
            <button
              onClick={handleExportAllData}
              className="btn btn-secondary flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Export All Data
            </button>
          </div>

          {/* Import Data */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-2">Import Data</h4>
            <p className="text-sm text-gray-600 mb-4">
              Import previously exported data to restore your analytics.
            </p>
            <div className="flex items-center">
              <input
                type="file"
                accept=".json"
                onChange={handleImportData}
                className="hidden"
                id="import-file"
              />
              <label
                htmlFor="import-file"
                className="btn btn-secondary flex items-center cursor-pointer"
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose File to Import
              </label>
            </div>
          </div>

          {/* Clear All Data */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-sm font-medium text-gray-900 mb-2 text-red-700">
              Danger Zone
            </h4>
            <p className="text-sm text-gray-600 mb-4">
              Permanently delete all uploaded data and analytics. This action cannot be undone.
            </p>
            <button
              onClick={handleClearData}
              className="btn btn-danger flex items-center"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All Data
            </button>
          </div>
        </div>
      </div>

      {/* Information */}
      <div className="card border-primary-200 bg-primary-50">
        <div className="card-body">
          <div className="flex items-start">
            <Info className="h-5 w-5 text-primary-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-medium text-primary-900">
                About Data Storage
              </h4>
              <div className="text-sm text-primary-800 mt-2 space-y-1">
                <p>• All data is stored locally in your browser using localStorage</p>
                <p>• No data is sent to external servers or stored in the cloud</p>
                <p>• Clearing browser data will permanently delete all analytics</p>
                <p>• Regular exports are recommended for backup purposes</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;