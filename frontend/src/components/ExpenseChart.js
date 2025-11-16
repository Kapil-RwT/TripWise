import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';
import './ExpenseChart.css';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

function ExpenseChart({ chartType = 'pie', data, title }) {
  if (!data || data.length === 0) {
    return <div className="no-data">No data available</div>;
  }

  const colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#95E1D3', '#F38181', '#9B9B9B'];

  if (chartType === 'pie') {
    const chartData = {
      labels: data.map((item) => item._id || item.category),
      datasets: [
        {
          data: data.map((item) => item.total),
          backgroundColor: colors.slice(0, data.length),
          borderColor: '#fff',
          borderWidth: 2,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 15,
            font: {
              size: 12,
            },
          },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ₹${value} (${percentage}%)`;
            },
          },
        },
      },
    };

    return (
      <div className="expense-chart">
        <h3>{title}</h3>
        <Pie data={chartData} options={options} />
      </div>
    );
  }

  if (chartType === 'bar') {
    const chartData = {
      labels: data.map((item) => item._id || `Month ${item._id}`),
      datasets: [
        {
          label: 'Spending',
          data: data.map((item) => item.total),
          backgroundColor: '#3b82f6',
          borderRadius: 4,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: true,
      indexAxis: 'x',
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => `₹${context.parsed.y}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value) => `₹${value}`,
          },
        },
      },
    };

    return (
      <div className="expense-chart">
        <h3>{title}</h3>
        <Bar data={chartData} options={options} />
      </div>
    );
  }

  return null;
}

export default ExpenseChart;