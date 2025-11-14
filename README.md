# WhatsApp Analytics Dashboard

A comprehensive web-based analytics dashboard that processes exported WhatsApp chat logs from customer support channels and visualizes actionable performance insights.

## 🔧 Tech Stack & Architecture

- **Frontend**: React.js with Chart.js for data visualization
- **Backend**: Node.js with Express for chat log parsing & data aggregation
- **Storage**: Browser localStorage for persistent offline data
- **Styling**: TailwindCSS for responsive design

## 📊 Core Features

### File Upload & Parsing
- Drag-and-drop upload zone for WhatsApp export files (.txt)
- Intelligent parsing of chat structure with regex patterns
- Extraction of timestamps, phone numbers, and agent names
- Message type identification (PIN reset, SIM swap, escalation, etc.)
- Response time and resolution time calculations

### Local Data Persistence
- Browser localStorage for offline data storage
- Historical upload tracking and comparison
- Data export/import functionality
- Clear data and re-upload controls

### Dashboard Visualizations
- **Daily Summary Cards**: Total requests, success rate, average response time
- **Volume Metrics**: Requests per day/week, peak hours, channel breakdown
- **Request Type Breakdown**: PIN Reset, Verification, SIM Swap, Reversal analysis
- **Agent Performance**: Requests handled, response times, escalation rates
- **Issue Analysis**: Top failure reasons and customer experience trends

### Interactive Features
- Date range filtering (Today | Yesterday | This Week)
- Channel filtering (Connect vs Trade Partner)
- Drill-down capabilities on charts
- Export functionality for PDF/Excel summaries
- Real-time data updates

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)

### Installation

1. Clone or download the project
2. Install dependencies for both backend and frontend:
```bash
npm run install
```

### Running the Application

#### Development Mode
```bash
npm run dev
```
This will start both the backend server (port 3001) and frontend development server (port 3000) concurrently.

#### Production Mode
```bash
npm run start
```

### Individual Component Setup

#### Backend Only
```bash
cd backend
npm install
npm start  # or npm run dev for development
```

#### Frontend Only
```bash
cd frontend
npm install
npm start
```

## 📁 Project Structure

```
support-analytics-dashboard/
├── backend/
│   ├── server.js              # Express server with API endpoints
│   ├── parseChatLog.js        # Main WhatsApp chat parser
│   ├── utils/
│   │   └── patterns.js        # Regex patterns and utilities
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.js             # Main React component with routing
│   │   ├── components/        # Reusable UI components
│   │   │   ├── Navbar.js
│   │   │   ├── Sidebar.js
│   │   │   └── LoadingSpinner.js
│   │   ├── views/             # Main page components
│   │   │   ├── DashboardView.jsx
│   │   │   ├── UploadView.jsx
│   │   │   ├── HistoryView.jsx
│   │   │   └── SettingsView.jsx
│   │   ├── charts/            # Chart.js visualization components
│   │   │   ├── VolumeChart.jsx
│   │   │   ├── RequestTypeChart.jsx
│   │   │   ├── AgentPerformanceChart.jsx
│   │   │   └── HourlyDistributionChart.jsx
│   │   ├── services/
│   │   │   └── StorageService.js  # localStorage management
│   │   └── styles/
│   │       └── index.css      # TailwindCSS styles
│   ├── public/
│   │   └── index.html
│   └── package.json
└── package.json               # Root package.json for scripts
```

## 🧩 API Endpoints

### Backend Server (Port 3001)

- `GET /api/health` - Health check endpoint
- `POST /api/upload` - Upload and parse WhatsApp chat file
- `POST /api/parse` - Parse WhatsApp chat text directly
- `GET /api/history` - Get upload history (placeholder - uses localStorage)

## 📱 How to Export WhatsApp Chat

1. Open WhatsApp and navigate to the chat you want to analyze
2. Tap the three dots menu → More → Export chat
3. Choose **"Without Media"** option
4. Save the .txt file and upload it to the dashboard

## 💾 Data Storage

All analytics data is stored locally in your browser using localStorage:
- No data sent to external servers
- Offline functionality
- Automatic data persistence
- Export/import capabilities for backup

## 🧪 Development Phases

### Phase 1 (MVP) ✅
- ✅ Build upload + parsing workflow
- ✅ Render summary metrics + charts
- ✅ Save parsed data to localStorage
- ✅ Support single-day analytics

### Phase 2 (Enhanced)
- ✅ Add weekly aggregation
- ✅ Add agent & issue analytics
- ✅ Implement data export

### Phase 3 (Advanced)
- 🔄 Predictive volume forecasting
- 🔄 Real-time data updates
- 🔄 Alerts for abnormal response times

## 🎯 Supported WhatsApp Chat Patterns

The parser recognizes various message types:
- **PIN Reset**: PIN reset, forgot PIN, PIN change
- **SIM Swap**: SIM swap, SIM replacement
- **Verification**: KYC, identity verification, document issues
- **Reversal**: Transaction reversal, refunds
- **Escalation**: Supervisor requests, manager escalation
- **Common Issues**: Affidavit, picture mismatch, threshold exceeded

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🔧 Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000 and 3001 are available
2. **CORS errors**: Backend includes CORS middleware for local development
3. **File upload limits**: Maximum file size is 10MB
4. **Browser storage**: Clear localStorage if experiencing data issues

### Support

For technical support or feature requests, please create an issue in the repository.

---

Built with ❤️ for efficient WhatsApp customer support analytics.