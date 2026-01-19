'use client';

import { useEffect, useState } from 'react';
import MonthlyCalendar from '@/components/MonthlyCalendar';

export default function DashboardPage() {
  const [summary, setSummary] = useState({
    totalHours: 0,
    daysWorked: 0,
    avgHoursPerDay: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMonthlySummary();
  }, []);

  const fetchMonthlySummary = async () => {
    try {
      const token = localStorage.getItem('token');
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/time-entries/summary/monthly/${year}/${month}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
      }
    } catch (error) {
      console.error('Failed to fetch summary:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-600">Track your work hours</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">This Month</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">
            {loading ? '...' : summary.totalHours.toFixed(1)} hrs
          </div>
          <div className="text-sm text-green-600 mt-1">
            {summary.daysWorked} days worked
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Average/Day</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">
            {loading ? '...' : summary.avgHoursPerDay.toFixed(1)} hrs
          </div>
          <div className="text-sm text-gray-500 mt-1">this month</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Pending Approval</div>
          <div className="text-3xl font-bold text-yellow-600 mt-2">
            {loading ? '...' : summary.pendingCount}
          </div>
          <div className="text-sm text-gray-500 mt-1">entries</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Quick Add</div>
          <a
            href="/dashboard/new-entry"
            className="mt-2 block w-full text-center px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
          >
            ➕ New Entry
          </a>
        </div>
      </div>

      {/* Monthly Calendar */}
      <MonthlyCalendar />
    </div>
  );
}
