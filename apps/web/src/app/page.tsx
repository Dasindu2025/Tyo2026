import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center space-y-8 p-8">
        <div className="space-y-4">
          <h1 className="text-5xl font-bold text-gray-900">
            Tyotrack
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl">
            Enterprise Worktime Management System
          </p>
          <p className="text-gray-500">
            Track time with automatic midnight-split, hour type calculations, and comprehensive reporting
          </p>
        </div>

        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Employee Login
          </Link>
          <Link
            href="/admin/login"
            className="px-6 py-3 bg-gray-800 text-white rounded-lg font-medium hover:bg-gray-900 transition-colors"
          >
            Admin Login
          </Link>
        </div>

        <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="font-semibold text-lg mb-2">Auto-Split</h3>
            <p className="text-gray-600 text-sm">
              Automatic midnight crossing detection and splitting
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="font-semibold text-lg mb-2">Hour Types</h3>
            <p className="text-gray-600 text-sm">
              Day, evening, and night hour calculations
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="font-semibold text-lg mb-2">Reporting</h3>
            <p className="text-gray-600 text-sm">
              Comprehensive reports with CSV export
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
