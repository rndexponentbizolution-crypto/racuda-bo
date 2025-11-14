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

const AgentPerformanceChart = ({ data, metric = 'handled' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-container flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p>No agent performance data available</p>
        </div>
      </div>
    );
  }

  // Sort agents by the selected metric
  const sortedData = [...data].sort((a, b) => {
    switch (metric) {
      case 'handled':
        return b.handled - a.handled;
      case 'avgResponse':
        return a.avgResponseTime - b.avgResponseTime; // Lower is better
      case 'resolutions':
        return b.resolutions - a.resolutions;
      default:
        return b.handled - a.handled;
    }
  });

  // Get metric values and colors
  const getMetricData = () => {
    switch (metric) {
      case 'handled':
        return {
          values: sortedData.map(agent => agent.handled || 0),
          label: 'Requests Handled',
          color: 'rgba(59, 130, 246, 0.8)',
          borderColor: 'rgba(59, 130, 246, 1)',
          suffix: ''
        };
      case 'avgResponse':
        return {
          values: sortedData.map(agent => agent.avgResponseTime || 0),
          label: 'Avg Response Time (minutes)',
          color: 'rgba(245, 158, 11, 0.8)',
          borderColor: 'rgba(245, 158, 11, 1)',
          suffix: 'm'
        };
      case 'resolutions':
        return {
          values: sortedData.map(agent => agent.resolutions || 0),
          label: 'Resolutions',
          color: 'rgba(16, 185, 129, 0.8)',
          borderColor: 'rgba(16, 185, 129, 1)',
          suffix: ''
        };
      default:
        return {
          values: sortedData.map(agent => agent.handled || 0),
          label: 'Requests Handled',
          color: 'rgba(59, 130, 246, 0.8)',
          borderColor: 'rgba(59, 130, 246, 1)',
          suffix: ''
        };
    }
  };

  const metricData = getMetricData();

  const chartData = {
    labels: sortedData.map(agent => agent.name),
    datasets: [
      {
        label: metricData.label,
        data: metricData.values,
        backgroundColor: metricData.color,
        borderColor: metricData.borderColor,
        borderWidth: 1,
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y', // Horizontal bars
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: `Agent Performance - ${metricData.label}`,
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
        borderColor: metricData.borderColor,
        borderWidth: 1,
        callbacks: {
          label: function(context) {
            const value = context.parsed.x;
            const formattedValue = metric === 'avgResponse' 
              ? `${value.toFixed(1)}${metricData.suffix}`
              : `${value.toLocaleString()}${metricData.suffix}`;
            return `${metricData.label}: ${formattedValue}`;
          }
        }
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            const formattedValue = metric === 'avgResponse' 
              ? `${value.toFixed(1)}m`
              : value.toLocaleString();
            return formattedValue;
          },
          color: '#6B7280',
        },
        grid: {
          color: 'rgba(229, 231, 235, 0.8)',
        },
      },
      y: {
        ticks: {
          color: '#6B7280',
        },
        grid: {
          display: false,
        },
      },
    },
    elements: {
      bar: {
        borderRadius: 4,
      },
    },
  };

  return (
    <div className="space-y-4">
      {/* Metric selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => {}} // This would be handled by parent component
          className={`px-3 py-1 text-sm rounded-md transition-colors ${
            metric === 'handled'
              ? 'bg-primary-100 text-primary-800 border border-primary-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
          }`}
        >
          Requests Handled
        </button>
        <button
          onClick={() => {}} // This would be handled by parent component
          className={`px-3 py-1 text-sm rounded-md transition-colors ${
            metric === 'avgResponse'
              ? 'bg-primary-100 text-primary-800 border border-primary-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
          }`}
        >
          Avg Response Time
        </button>
        <button
          onClick={() => {}} // This would be handled by parent component
          className={`px-3 py-1 text-sm rounded-md transition-colors ${
            metric === 'resolutions'
              ? 'bg-primary-100 text-primary-800 border border-primary-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
          }`}
        >
          Resolutions
        </button>
      </div>

      <div className="chart-container">
        <Bar data={chartData} options={options} />
      </div>

      {/* Agent performance table */}
      <div className="mt-4">
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-3">Agent Performance Summary</h4>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Requests</th>
                  <th>Avg Response</th>
                  <th>Resolutions</th>
                  <th>Success Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedData.slice(0, 10).map((agent, index) => { // Show top 10
                  const successRate = agent.handled > 0 
                    ? ((agent.resolutions / agent.handled) * 100).toFixed(1)
                    : '0.0';
                  
                  return (
                    <tr key={agent.name} className={index < 3 ? 'bg-yellow-50' : ''}>
                      <td className="font-medium">
                        {agent.name}
                        {index < 3 && (
                          <span className="ml-2 text-xs font-normal text-yellow-600">
                            #{index + 1}
                          </span>
                        )}
                      </td>
                      <td>{(agent.handled || 0).toLocaleString()}</td>
                      <td>
                        {agent.avgResponseTime 
                          ? `${agent.avgResponseTime.toFixed(1)}m`
                          : 'N/A'
                        }
                      </td>
                      <td>{(agent.resolutions || 0).toLocaleString()}</td>
                      <td>
                        <span className={`status-${
                          parseFloat(successRate) >= 80 ? 'success' :
                          parseFloat(successRate) >= 60 ? 'warning' : 'danger'
                        }`}>
                          {successRate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {sortedData.length > 10 && (
            <p className="text-sm text-gray-500 mt-2 text-center">
              Showing top 10 agents. Total: {sortedData.length} agents
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgentPerformanceChart;