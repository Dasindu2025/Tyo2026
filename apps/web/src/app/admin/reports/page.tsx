'use client';

import { useState, useEffect } from 'react';

interface ReportRow {
  employeeCode: string;
  employeeName: string;
  date: string;
  projectCode: string;
  projectName: string;
  workplaceCode: string;
  startTime: string;
  endTime: string;
  totalHours: number;
  dayMinutes: number;
  eveningMinutes: number;
  nightMinutes: number;
  status: string;
  isSplitEntry: boolean;
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportRow[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    employeeId: '',
    projectId: '',
    startDate: getFirstDayOfMonth(),
    endDate: getTodayDate(),
  });

  useEffect(() => {
    fetchEmployees();
    fetchProjects();
  }, []);

  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    }
  };

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/projects`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (filters.employeeId) params.append('employeeId', filters.employeeId);
      if (filters.projectId) params.append('projectId', filters.projectId);
      params.append('startDate', filters.startDate);
      params.append('endDate', filters.endDate);

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reports/employee-detail?${params.toString()}`,
        {
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setReportData(data.report || []);
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (filters.employeeId) params.append('employeeId', filters.employeeId);
      if (filters.projectId) params.append('projectId', filters.projectId);
      params.append('startDate', filters.startDate);
      params.append('endDate', filters.endDate);
      params.append('format', 'csv');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reports/employee-detail?${params.toString()}`,
        {
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${filters.startDate}-${filters.endDate}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  };

  const totalHours = reportData.reduce((sum, row) => sum + row.totalHours, 0);
  const totalDayHours = reportData.reduce((sum, row) => sum + row.dayMinutes / 60, 0);
  const totalEveningHours = reportData.reduce((sum, row) => sum + row.eveningMinutes / 60, 0);
  const totalNightHours = reportData.reduce((sum, row) => sum + row.nightMinutes / 60, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Reports</h2>
        <p className="text-gray-600">Generate and export time entry reports</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">Report Filters</h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Employee
            </label>
            <select
              value={filters.employeeId}
              onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employeeCode} - {emp.firstName} {emp.lastName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project
            </label>
            <select
              value={filters.projectId}
              onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="">All Projects</option>
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.projectCode} - {proj.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button
            onClick={handleGenerateReport}
            disabled={loading}
            className="px-6 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          {reportData.length > 0 && (
            <button
              onClick={handleExportCSV}
              className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              📥 Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      {reportData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="text-sm text-gray-500">Total Hours</div>
            <div className="text-2xl font-bold text-gray-900">{totalHours.toFixed(1)}h</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="text-sm text-gray-500">Day Hours</div>
            <div className="text-2xl font-bold text-blue-600">{totalDayHours.toFixed(1)}h</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="text-sm text-gray-500">Evening Hours</div>
            <div className="text-2xl font-bold text-orange-600">{totalEveningHours.toFixed(1)}h</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="text-sm text-gray-500">Night Hours</div>
            <div className="text-2xl font-bold text-purple-600">{totalNightHours.toFixed(1)}h</div>
          </div>
        </div>
      )}

      {/* Report Table */}
      {reportData.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Project</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Day</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Evening</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Night</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reportData.map((row, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{row.employeeCode}</div>
                    <div className="text-xs text-gray-500">{row.employeeName}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div>{row.startTime} - {row.endTime}</div>
                    {row.isSplitEntry && <span className="text-xs text-blue-600">Split</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{row.projectCode}</div>
                    <div className="text-xs text-gray-500">{row.projectName}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{row.workplaceCode}</td>
                  <td className="px-4 py-3 text-right font-medium">{row.totalHours.toFixed(1)}h</td>
                  <td className="px-4 py-3 text-right text-blue-600">{(row.dayMinutes / 60).toFixed(1)}h</td>
                  <td className="px-4 py-3 text-right text-orange-600">{(row.eveningMinutes / 60).toFixed(1)}h</td>
                  <td className="px-4 py-3 text-right text-purple-600">{(row.nightMinutes / 60).toFixed(1)}h</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs ${
                      row.status === 'APPROVED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && reportData.length === 0 && filters.startDate && (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center text-gray-500">
          No data found for the selected filters. Try adjusting your date range or filters.
        </div>
      )}
    </div>
  );
}

function getFirstDayOfMonth(): string {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}
