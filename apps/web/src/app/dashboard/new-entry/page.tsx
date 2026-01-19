'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Project {
  id: string;
  projectCode: string;
  name: string;
}

interface Workplace {
  id: string;
  workplaceCode: string;
  name: string;
}

interface MidnightSplitPreview {
  willSplit: boolean;
  entries: Array<{
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
  }>;
  totalMinutes: number;
}

export default function NewTimeEntryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedDate = searchParams?.get('date') || '';

  const [projects, setProjects] = useState<Project[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Form fields
  const [selectedDate, setSelectedDate] = useState(preselectedDate || getTodayDate());
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedWorkplace, setSelectedWorkplace] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [notes, setNotes] = useState('');
  const [isFullDay, setIsFullDay] = useState(false);

  const [splitPreview, setSplitPreview] = useState<MidnightSplitPreview | null>(null);

  useEffect(() => {
    fetchProjects();
    fetchWorkplaces();
  }, []);

  useEffect(() => {
    // Calculate split preview when times change
    if (startTime && endTime) {
      calculateSplitPreview();
    }
  }, [startTime, endTime, selectedDate]);

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/projects`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects.filter((p: any) => p.isActive));
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  };

  const fetchWorkplaces = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/workplaces`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkplaces(data.workplaces.filter((w: any) => w.isActive));
      }
    } catch (err) {
      console.error('Failed to fetch workplaces:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSplitPreview = () => {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    const crossesMidnight = endMinutes <= startMinutes;

    if (crossesMidnight) {
      // Calculate split
      const firstDuration = (24 * 60) - startMinutes;
      const secondDuration = endMinutes;

      const nextDate = addDays(selectedDate, 1);

      setSplitPreview({
        willSplit: true,
        entries: [
          {
            date: selectedDate,
            startTime,
            endTime: '23:59:59',
            durationMinutes: firstDuration,
          },
          {
            date: nextDate,
            startTime: '00:00:00',
            endTime,
            durationMinutes: secondDuration,
          },
        ],
        totalMinutes: firstDuration + secondDuration,
      });
    } else {
      const duration = endMinutes - startMinutes;
      setSplitPreview({
        willSplit: false,
        entries: [
          {
            date: selectedDate,
            startTime,
            endTime,
            durationMinutes: duration,
          },
        ],
        totalMinutes: duration,
      });
    }
  };

  const handleFullDayToggle = () => {
    if (!isFullDay) {
      setStartTime('00:00');
      setEndTime('23:59');
    }
    setIsFullDay(!isFullDay);
  };

  const validateForm = (): string | null => {
    if (!selectedProject) return 'Please select a project';
    if (!selectedWorkplace) return 'Please select a workplace';
    if (!selectedDate) return 'Please select a date';
    if (!startTime || !endTime) return 'Please select start and end times';

    // Check future date
    if (isFutureDate(selectedDate)) {
      return 'Cannot create entries for future dates';
    }

    // Check time validity
    if (startTime === endTime) {
      return 'Start and end times must be different';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/time-entries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: selectedProject,
          workplaceId: selectedWorkplace,
          entryDate: selectedDate,
          startTime,
          endTime,
          notes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to create entry');
      }

      setSuccess(true);
      
      // Redirect after success
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <div className="text-green-600 text-5xl mb-4">✓</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Entry Created!</h2>
        <p className="text-gray-600">
          {splitPreview?.willSplit
            ? `Your entry was split across ${splitPreview.entries.length} days`
            : 'Your time entry has been submitted for approval'}
        </p>
        <p className="text-sm text-gray-500 mt-4">Redirecting to dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">New Time Entry</h2>
        <p className="text-gray-600">Log your work hours</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Date Selection */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4">Date</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Entry Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={getTodayDate()}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Cannot select future dates
            </p>
          </div>
        </div>

        {/* Project & Workplace Selection */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4">Project & Location</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Project
              </label>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
              >
                <option value="">Select project...</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.projectCode} - {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Workplace
              </label>
              <select
                value={selectedWorkplace}
                onChange={(e) => setSelectedWorkplace(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
              >
                <option value="">Select workplace...</option>
                {workplaces.map((workplace) => (
                  <option key={workplace.id} value={workplace.id}>
                    {workplace.workplaceCode} - {workplace.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Time Selection */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Working Hours</h3>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFullDay}
                onChange={handleFullDayToggle}
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700">Full Day (24hrs)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={isFullDay}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                disabled={isFullDay}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                required
              />
            </div>
          </div>
        </div>

        {/* Midnight-Split Preview */}
        {splitPreview && (
          <div className={`rounded-lg shadow-sm p-6 ${splitPreview.willSplit ? 'bg-yellow-50 border border-yellow-200' : 'bg-blue-50 border border-blue-200'}`}>
            <h3 className="text-lg font-semibold mb-3">
              {splitPreview.willSplit ? '⚠️ Midnight Split Preview' : '✓ Entry Preview'}
            </h3>

            {splitPreview.willSplit && (
              <p className="text-sm text-yellow-700 mb-4">
                Your entry crosses midnight and will be automatically split into {splitPreview.entries.length} entries:
              </p>
            )}

            <div className="space-y-3">
              {splitPreview.entries.map((entry, index) => (
                <div key={index} className="bg-white rounded p-3 border border-gray-200">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-gray-900">
                        {formatDate(entry.date)}
                      </div>
                      <div className="text-sm text-gray-600">
                        {entry.startTime} → {entry.endTime}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary-600">
                        {(entry.durationMinutes / 60).toFixed(1)}h
                      </div>
                      <div className="text-xs text-gray-500">
                        {entry.durationMinutes} min
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-900">Total Duration:</span>
                <span className="text-xl font-bold text-primary-600">
                  {(splitPreview.totalMinutes / 60).toFixed(2)}h
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4">Notes (Optional)</h3>
          
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Add any additional details about this time entry..."
            maxLength={1000}
          />
          <p className="text-xs text-gray-500 mt-1">
            {notes.length}/1000 characters
          </p>
        </div>

        {/* Submit Buttons */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="flex-1 px-6 py-3 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Entry'}
          </button>
        </div>
      </form>
    </div>
  );
}

// Helper functions
function getTodayDate(): string {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

function isFutureDate(dateStr: string): boolean {
  const inputDate = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  inputDate.setHours(0, 0, 0, 0);
  return inputDate > today;
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
