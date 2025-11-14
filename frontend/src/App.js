import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './styles/index.css';

// Components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LoadingSpinner from './components/LoadingSpinner';

// Views
import DashboardView from './views/DashboardView';
import UploadView from './views/UploadView';
import HistoryView from './views/HistoryView';
import SettingsView from './views/SettingsView';

// Services
import storageService from './services/StorageService';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [uploads, setUploads] = useState([]);
  const [aggregatedStats, setAggregatedStats] = useState(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setIsLoading(true);
      
      // Load stored data
      const storedUploads = storageService.getAllUploads();
      const stats = storageService.getAggregatedStats();
      
      setUploads(storedUploads);
      setAggregatedStats(stats);
      
      console.log('App initialized successfully');
      console.log('Loaded uploads:', storedUploads.length);
    } catch (error) {
      console.error('Failed to initialize app:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshData = () => {
    const storedUploads = storageService.getAllUploads();
    const stats = storageService.getAggregatedStats();
    
    setUploads(storedUploads);
    setAggregatedStats(stats);
  };

  const handleUploadSuccess = (newUpload) => {
    console.log('New upload completed:', newUpload);
    refreshData();
  };

  const handleDeleteUpload = (uploadId) => {
    const success = storageService.deleteUpload(uploadId);
    if (success) {
      refreshData();
    }
    return success;
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Initializing WhatsApp Analytics Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              style: {
                background: '#10b981',
              },
            },
            error: {
              style: {
                background: '#ef4444',
              },
            },
          }}
        />

        {/* Navigation Bar */}
        <Navbar 
          onToggleSidebar={toggleSidebar}
          uploadsCount={uploads.length}
          currentView={currentView}
        />

        <div className="flex">
          {/* Sidebar */}
          <Sidebar 
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            currentView={currentView}
            onViewChange={setCurrentView}
            uploads={uploads}
            stats={aggregatedStats}
          />

          {/* Main Content */}
          <main className={`flex-1 transition-all duration-300 ${
            sidebarOpen ? 'ml-64' : 'ml-0'
          } lg:ml-64`}>
            <div className="container mx-auto px-4 py-6">
              <Routes>
                <Route 
                  path="/" 
                  element={<Navigate to="/dashboard" replace />} 
                />
                
                <Route 
                  path="/dashboard" 
                  element={
                    <DashboardView 
                      uploads={uploads}
                      aggregatedStats={aggregatedStats}
                      onRefresh={refreshData}
                    />
                  } 
                />
                
                <Route 
                  path="/upload" 
                  element={
                    <UploadView 
                      onUploadSuccess={handleUploadSuccess}
                      onRefresh={refreshData}
                    />
                  } 
                />
                
                <Route 
                  path="/history" 
                  element={
                    <HistoryView 
                      uploads={uploads}
                      onDelete={handleDeleteUpload}
                      onRefresh={refreshData}
                    />
                  } 
                />
                
                <Route 
                  path="/settings" 
                  element={
                    <SettingsView 
                      onClearData={() => {
                        storageService.clearAllData();
                        refreshData();
                      }}
                      storageInfo={storageService.getStorageInfo()}
                    />
                  } 
                />
                
                {/* Catch all route */}
                <Route 
                  path="*" 
                  element={
                    <div className="text-center py-12">
                      <h1 className="text-2xl font-bold text-gray-900 mb-4">
                        Page Not Found
                      </h1>
                      <p className="text-gray-600 mb-6">
                        The page you're looking for doesn't exist.
                      </p>
                      <button 
                        onClick={() => setCurrentView('dashboard')}
                        className="btn btn-primary"
                      >
                        Go to Dashboard
                      </button>
                    </div>
                  } 
                />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;