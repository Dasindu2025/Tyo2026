'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface DashboardStats {
  totalEmployees: number;
  activeProjects: number;
  pendingApprovals: number;
  thisMonthHours: number;
}

interface RecentEntry {
  id: string;
  employeeCode: string;
  employeeName: string;
  entryDate: string;
  durationMinutes: number;
  status: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    activeProjects: 0,
    pendingApprovals: 0,
    thisMonthHours: 0,
  });
  const [recentEntries, setRecentEntries] = useState<RecentEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const token = localStorage.getItem('token');

    try {
      // Fetch users
      const usersRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const usersData = await usersRes.json();
      
      // Fetch projects
      const projectsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/projects`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const projectsData = await projectsRes.json();

      // Fetch pending approvals
      const approvalsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/time-entries/pending`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const approvalsData = await approvalsRes.json();

      // Fetch recent entries
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const entriesRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/time-entries?startDate=${startOfMonth.toISOString().split('T')[0]}&endDate=${now.toISOString().split('T')[0]}`,
        {
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );
      const entriesData = await entriesRes.json();

      // Calculate stats
      const totalMinutes = entriesData.entries?.reduce((sum: number, e: any) => sum + e.durationMinutes, 0) || 0;

      setStats({
        totalEmployees: usersData.users?.filter((u: any) => u.isActive).length || 0,
        activeProjects: projectsData.projects?.filter((p: any) => p.isActive).length || 0,
        pendingApprovals: approvalsData.entries?.length || 0,
        thisMonthHours: totalMinutes / 60,
      });

      // Set recent entries (last 5)
      const recent = (entriesData.entries || [])
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5)
        .map((e: any) => ({
          id: e.id,
          employeeCode: e.employee?.employeeCode || 'N/A',
          employeeName: `${e.employee?.firstName || ''} ${e.employee?.lastName || ''}`.trim() || 'Unknown',
          entryDate: e.entryDate,
          durationMinutes: e.durationMinutes,
          status: e.status,
          createdAt: e.createdAt,
        }));

      setRecentEntries(recent);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
        <p className="text-gray-600">Manage employees, projects, and time entries</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Total Employees</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalEmployees}</div>
          <Link href="/admin/users" className="text-sm text-primary-600 hover:underline mt-2 inline-block">
            View all →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Active Projects</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.activeProjects}</div>
          <Link href="/admin/projects" className="text-sm text-primary-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">Pending Approvals</div>
          <div className="text-3xl font-bold text-yellow-600 mt-2">{stats.pendingApprovals}</div>
          <Link href="/admin/approvals" className="text-sm text-yellow-600 hover:underline mt-2 inline-block">
            Review →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="text-sm text-gray-500">This Month Hours</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.thisMonthHours.toFixed(1)}</div>
          <Link href="/admin/reports" className="text-sm text-primary-600 hover:underline mt-2 inline-block">
            View reports →
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/admin/users"
            className="p-4 border border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
          >
            <div className="text-2xl mb-2">👥</div>
            <div className="font-medium">Manage Employees</div>
            <div className="text-sm text-gray-500">Add, edit, or deactivate</div>
          </Link>

          <Link
            href="/admin/projects"
            className="p-4 border border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors"
          >
            <div className="text-2xl mb-2">📋</div>
            <div className="font-medium">Manage Projects</div>
            <div className="text-sm text-gray-500">Create and organize</div>
          </Link>

          <Link
            href="/admin/approvals"
            className="p-4 border border-yellow-200 rounded-lg hover:border-yellow-500 hover:bg-yellow-50 transition-colors"
          >
            <div className="text-2xl mb-2">✅</div>
            <div className="font-medium">Review Approvals</div>
            <div className="text-sm text-gray-500">
              {stats.pendingApprovals > 0 ? `${stats.pendingApprovals} pending` : 'No pending entries'}
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Recent Time Entries</h3>
          <Link href="/admin/time-entries" className="text-sm text-primary-600 hover:underline">
            View all →
          </Link>
        </div>

        {recentEntries.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            No recent entries
          </div>
        ) : (
          <div className="space-y-3">
            {recentEntries.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-900">
                      {entry.employeeCode}
                    </span>
                    <span className="text-sm text-gray-600">
                      {entry.employeeName}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {new Date(entry.entryDate).toLocaleDateString()} • {(entry.durationMinutes / 60).toFixed(1)}h
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(entry.status)}
                  <span className="text-xs text-gray-400">
                    {formatTimeAgo(entry.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
