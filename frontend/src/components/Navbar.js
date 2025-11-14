import React from 'react';
import { Menu, X, BarChart3, Upload, History, Settings, Bell } from 'lucide-react';

const Navbar = ({ 
  onToggleSidebar, 
  uploadsCount = 0, 
  currentView = 'dashboard' 
}) => {
  const getPageTitle = (view) => {
    switch (view) {
      case 'dashboard': return 'Analytics Dashboard';
      case 'upload': return 'Upload Chat Log';
      case 'history': return 'Upload History';
      case 'settings': return 'Settings';
      default: return 'WhatsApp Analytics';
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left side */}
          <div className="flex items-center">
            {/* Mobile menu button */}
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
            >
              <Menu className="h-6 w-6" />
            </button>

            {/* Logo and title */}
            <div className="flex items-center ml-4 lg:ml-0">
              <div className="flex-shrink-0 flex items-center">
                <div className="bg-primary-600 rounded-lg p-2">
                  <BarChart3 className="h-6 w-6 text-white" />
                </div>
                <div className="ml-3">
                  <h1 className="text-xl font-semibold text-gray-900">
                    WhatsApp Analytics
                  </h1>
                  <p className="text-sm text-gray-500">
                    {getPageTitle(currentView)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right side */}
          <div className="flex items-center space-x-4">
            {/* Upload count badge */}
            {uploadsCount > 0 && (
              <div className="hidden sm:flex items-center text-sm text-gray-600">
                <History className="h-4 w-4 mr-1" />
                <span>{uploadsCount} uploads</span>
              </div>
            )}

            {/* Quick actions */}
            <div className="flex items-center space-x-2">
              <button
                className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md transition-colors"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
              </button>
              
              <button
                className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md transition-colors"
                title="Settings"
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>

            {/* Status indicator */}
            <div className="hidden sm:flex items-center">
              <div className="flex items-center text-sm">
                <div className="w-2 h-2 bg-success-500 rounded-full mr-2"></div>
                <span className="text-gray-600">Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;