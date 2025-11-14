import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const HourlyDistributionChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-container flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p>No hourly distribution data available</p>
        </div>
      </div>
    );
  }

  // Ensure we have 24 hours of data
  const hourlyData = Array.from({ length: 24 }, (_, hour) => {
    const existing = data.find(item => item.hour === hour);
    return {
      hour,
      count: existing ? existing.count : 0
    };
  });

  // Find peak hours
  const maxCount = Math.max(...hourlyData.map(item => item.count));
  const peakHours = hourlyData.filter(item => item.count === maxCount);

  // Format hour labels (24-hour to 12-hour format)
  const formatHour = (hour) => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
  };

  // Color bars based on activity level
  const getBarColor = (count) => {
    const percentage = maxCount > 0 ? (count / maxCount) : 0;
    
    if (percentage >= 0.8) return 'rgba(239, 68, 68, 0.8)'; // High activity - Red
    if (percentage >= 0.6) return 'rgba(245, 158, 11, 0.8)'; // Medium-high - Orange
    if (percentage >= 0.4) return 'rgba(59, 130, 246, 0.8)'; // Medium - Blue
    if (percentage >= 0.2) return 'rgba(16, 185, 129, 0.8)'; // Low-medium - Green
    return 'rgba(156, 163, 175, 0.8)'; // Low activity - Gray
  };

  const chartData = {
    labels: hourlyData.map(item => formatHour(item.hour)),
    datasets: [
      {
        label: 'Messages',
        data: hourlyData.map(item => item.count),
        backgroundColor: hourlyData.map(item => getBarColor(item.count)),
        borderColor: hourlyData.map(item => getBarColor(item.count).replace('0.8', '1')),
        borderWidth: 1,
        borderRadius: 2,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'Hourly Message Distribution',
        font: {
          size: 16,
          weight: 'bold',
        },
        color: '#374151',
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
        callbacks: {
          title: function(context) {
            const hour = context[0].dataIndex;
            return `${formatHour(hour)} (${hour}:00)`;
          },
          label: function(context) {
            const count = context.parsed.y;
            const percentage = maxCount > 0 ? ((count / maxCount) * 100).toFixed(1) : '0.0';
            return [
              `Messages: ${count.toLocaleString()}`,
              `Activity: ${percentage}% of peak`
            ];
          }
        }
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return value.toLocaleString();
          },
          color: '#6B7280',
        },
        grid: {
          color: 'rgba(229, 231, 235, 0.8)',
        },
      },
      x: {
        ticks: {
          color: '#6B7280',
          maxRotation: 45,
          font: {
            size: 10,
          },
        },
        grid: {
          display: false,
        },
      },
    },
    elements: {
      bar: {
        borderRadius: 2,
      },
    },
  };

  // Calculate summary statistics
  const totalMessages = hourlyData.reduce((sum, item) => sum + item.count, 0);
  const averagePerHour = totalMessages / 24;
  const peakHourInfo = peakHours.length > 0 ? peakHours[0] : null;

  // Identify time periods
  const getTimePeriodStats = () => {
    const periods = {
      'Night (12 AM - 6 AM)': hourlyData.slice(0, 6).reduce((sum, item) => sum + item.count, 0),
      'Morning (6 AM - 12 PM)': hourlyData.slice(6, 12).reduce((sum, item) => sum + item.count, 0),
      'Afternoon (12 PM - 6 PM)': hourlyData.slice(12, 18).reduce((sum, item) => sum + item.count, 0),
      'Evening (6 PM - 12 AM)': hourlyData.slice(18, 24).reduce((sum, item) => sum + item.count, 0),
    };
    
    return periods;
  };

  const periodStats = getTimePeriodStats();
  const busiestPeriod = Object.entries(periodStats).reduce((max, [period, count]) => 
    count > max.count ? { period, count } : max, 
    { period: '', count: 0 }
  );

  return (
    <div className="space-y-4">
      <div className="chart-container">
        <Bar data={chartData} options={options} />
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-primary-600">
            {totalMessages.toLocaleString()}
          </div>
          <div className="text-sm text-gray-600">Total Messages</div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-success-600">
            {averagePerHour.toFixed(1)}
          </div>
          <div className="text-sm text-gray-600">Avg per Hour</div>
        </div>
        
        {peakHourInfo && (
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-warning-600">
              {formatHour(peakHourInfo.hour)}
            </div>
            <div className="text-sm text-gray-600">Peak Hour</div>
          </div>
        )}
        
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-info-600">
            {maxCount.toLocaleString()}
          </div>
          <div className="text-sm text-gray-600">Peak Messages</div>
        </div>
      </div>

      {/* Time Period Breakdown */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-900 mb-3">Time Period Breakdown</h4>
        <div className="space-y-3">
          {Object.entries(periodStats).map(([period, count]) => {
            const percentage = totalMessages > 0 ? ((count / totalMessages) * 100).toFixed(1) : '0.0';
            const isBusiest = period === busiestPeriod.period;
            
            return (
              <div key={period} className="flex justify-between items-center">
                <div className="flex items-center">
                  <span className={`text-sm ${isBusiest ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                    {period}
                    {isBusiest && (
                      <span className="ml-2 text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded-full">
                        Busiest
                      </span>
                    )}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`${isBusiest ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                    {count.toLocaleString()}
                  </span>
                  <span className="text-gray-500 ml-1 text-sm">({percentage}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity Level Legend */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-900 mb-3">Activity Level Legend</h4>
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-400 rounded mr-2"></div>
            <span className="text-gray-700">Very High (80-100%)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-yellow-400 rounded mr-2"></div>
            <span className="text-gray-700">High (60-80%)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-blue-400 rounded mr-2"></div>
            <span className="text-gray-700">Medium (40-60%)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-400 rounded mr-2"></div>
            <span className="text-gray-700">Low (20-40%)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-gray-400 rounded mr-2"></div>
            <span className="text-gray-700">Very Low (0-20%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HourlyDistributionChart;