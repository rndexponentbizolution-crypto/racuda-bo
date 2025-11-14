import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  BarChart3, 
  Upload, 
  History, 
  Settings, 
  X,
  TrendingUp,
  Users,
  MessageSquare,
  Clock
} from 'lucide-react';

const Sidebar = ({ 
  isOpen, 
  onClose, 
  currentView, 
  onViewChange, 
  uploads = [], 
  stats = null 
}) => {
  const location = useLocation();

  const navigationItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: BarChart3,
      key: 'dashboard',
      description: 'Analytics overview'
    },
    {
      name: 'Upload Chat',
      path: '/upload',
      icon: Upload,
      key: 'upload',
      description: 'Upload new chat log'
    },
    {
      name: 'History',
      path: '/history',
      icon: History,
      key: 'history',
      description: 'View past uploads'
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: Settings,
      key: 'settings',
      description: 'App configuration'
    }
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-50 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:inset-0
      `}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 lg:hidden">
            <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.path}
                  onClick={() => {
                    onViewChange(item.key);
                    onClose();
                  }}
                  className={`
                    flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors
                    ${isActive(item.path)
                      ? 'bg-primary-100 text-primary-900 border-r-2 border-primary-600'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }
                  `}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  <div className="flex-1">
                    <div className="font-medium">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.description}</div>
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Stats Summary */}
          {stats && stats.totalUploads > 0 && (
            <div className="px-4 py-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex items-center text-sm">
                  <TrendingUp className="h-4 w-4 text-primary-600 mr-2" />
                  <span className="text-gray-600">
                    {stats.totalRequests.toLocaleString()} requests
                  </span>
                </div>
                
                <div className="flex items-center text-sm">
                  <MessageSquare className="h-4 w-4 text-success-600 mr-2" />
                  <span className="text-gray-600">
                    {stats.totalMessages.toLocaleString()} messages
                  </span>
                </div>
                
                <div className="flex items-center text-sm">
                  <Clock className="h-4 w-4 text-warning-600 mr-2" />
                  <span className="text-gray-600">
                    {stats.avgResponseTime.toFixed(1)}m avg response
                  </span>
                </div>
                
                <div className="flex items-center text-sm">
                  <Users className="h-4 w-4 text-info-600 mr-2" />
                  <span className="text-gray-600">
                    {stats.uniqueAgents} agents
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Recent uploads preview */}
          {uploads.length > 0 && (
            <div className="px-4 py-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-3">
                Recent Uploads ({uploads.length})
              </h3>
              <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
                {uploads.slice(0, 3).map((upload, index) => (
                  <div 
                    key={upload.id} 
                    className="text-xs text-gray-600 bg-gray-50 rounded px-2 py-1"
                  >
                    <div className="font-medium text-gray-800">
                      {upload.channel}
                    </div>
                    <div className="text-gray-500">
                      {new Date(upload.uploadDate).toLocaleDateString()}
                    </div>
                  </div>
                ))}
                {uploads.length > 3 && (
                  <div className="text-xs text-gray-500 text-center py-1">
                    +{uploads.length - 3} more
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Empty state message */}
          {uploads.length === 0 && (
            <div className="px-4 py-4 border-t border-gray-200">
              <div className="text-center text-sm text-gray-500">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p>No uploads yet.</p>
                <p>Upload your first chat log to get started!</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;