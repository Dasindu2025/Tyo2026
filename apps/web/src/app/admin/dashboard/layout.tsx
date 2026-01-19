'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      router.push('/admin/login');
      return;
    }

    const parsedUser = JSON.parse(userData);

    // Check if user is admin
    if (parsedUser.role !== 'COMPANY_ADMIN' && parsedUser.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }

    setUser(parsedUser);
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-gray-900 text-white shadow-lg sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold">Tyotrack Admin</h1>
              <span className="text-sm text-gray-400">Management Panel</span>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium">
                  {user?.firstName} {user?.lastName}
                </div>
                <div className="text-xs text-gray-400">
                  {user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Company Admin'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-gray-300 hover:text-white"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar + Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full md:w-64 flex-shrink-0">
            <nav className="space-y-1 bg-white rounded-lg shadow-sm p-4">
              <Link
                href="/admin/dashboard"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                📊 Dashboard
              </Link>
              <Link
                href="/admin/users"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                👥 Employees
              </Link>
              <Link
                href="/admin/projects"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                📋 Projects
              </Link>
              <Link
                href="/admin/workplaces"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                📍 Workplaces
              </Link>
              <Link
                href="/admin/approvals"
                className="block px-4 py-2 text-yellow-600 hover:bg-yellow-50 rounded-md font-medium"
              >
                ✅ Approvals
              </Link>
              <Link
                href="/admin/reports"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                📈 Reports
              </Link>
              <Link
                href="/admin/settings"
                className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                ⚙️ Settings
              </Link>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
