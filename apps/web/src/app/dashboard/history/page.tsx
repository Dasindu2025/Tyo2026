'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface TimeEntry {
  id: string;
  entryDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: string;
  isSplitEntry: boolean;
  originalEntryId?: string;
  notes?: string;
  project: {
    id: string;
    projectCode: string;
    name: string;
  };
  workplace: {
    workplaceCode: string;
    name: string;
  };
}

interface Project {
  id: string;
  projectCode: string;
  name: string;
}

export default function WorkHistoryPage() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [groupBy, setGroupBy] = useState<'date' | 'project'>('date');

  useEffect(() => {
    fetchProjects();
    fetchEntries();
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [selectedProject, startDate, endDate]);

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/projects`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  };

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      let url = `${process.env.NEXT_PUBLIC_API_URL}/api/time-entries?`;

      const params = new URLSearchParams();
      if (selectedProject) params.append('projectId', selectedProject);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(url + params.toString(), {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries || []);
      }
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSelectedProject('');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
  };

  // Filter entries by search query
  const filteredEntries = entries.filter(entry => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      entry.project.name.toLowerCase().includes(query) ||
      entry.project.projectCode.toLowerCase().includes(query) ||
      entry.workplace.workplaceCode.toLowerCase().includes(query) ||
      entry.notes?.toLowerCase().includes(query)
    );
  });

  // Group entries
  const groupedEntries = groupBy === 'date'
    ? groupByDate(filteredEntries)
    : groupByProject(filteredEntries);

  // Calculate totals
  const totalMinutes = filteredEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
  const totalHours = totalMinutes / 60;
  const uniqueDates = new Set(filteredEntries.map(e => e.entryDate)).size;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Work History</h2>
        <p className="text-gray-600">Complete record of your time entries</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Total Entries</div>
          <div className="text-2xl font-bold text-gray-900">{filteredEntries.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Total Hours</div>
          <div className="text-2xl font-bold text-primary-600">{totalHours.toFixed(1)}h</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Days Worked</div>
          <div className="text-2xl font-bold text-gray-900">{uniqueDates}</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Avg per Day</div>
          <div className="text-2xl font-bold text-gray-900">
            {uniqueDates > 0 ? (totalHours / uniqueDates).toFixed(1) : '0.0'}h
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">Filters</h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          {/* Project Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project
            </label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.projectCode} - {project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <button
              onClick={() => setGroupBy('date')}
              className={`px-4 py-2 rounded ${groupBy === 'date' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              Group by Date
            </button>
            <button
              onClick={() => setGroupBy('project')}
              className={`px-4 py-2 rounded ${groupBy === 'project' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              Group by Project
            </button>
          </div>

          <button
            onClick={clearFilters}
            className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Entries */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-gray-600">Loading entries...</div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <div className="text-gray-400 text-5xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No entries found</h3>
          <p className="text-gray-500 mb-6">Try adjusting your filters or create a new entry</p>
          <Link
            href="/dashboard/new-entry"
            className="inline-block px-6 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium"
          >
            Create Entry
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedEntries).map(([key, entries]) => (
            <div key={key} className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  {groupBy === 'date' ? formatGroupDate(key) : key}
                </h3>
                <div className="text-sm text-gray-600">
                  {entries.length} {entries.length === 1 ? 'entry' : 'entries'} • {' '}
                  {(entries.reduce((sum, e) => sum + e.durationMinutes, 0) / 60).toFixed(1)}h total
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {entries.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Entry Row Component
function EntryRow({ entry }: { entry: TimeEntry }) {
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

  return (
    <div className="p-6 hover:bg-gray-50 transition-colors">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-900">
              {new Date(entry.entryDate).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </span>
            <span className="text-sm text-gray-600">
              {entry.startTime} → {entry.endTime}
            </span>
            {entry.isSplitEntry && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                Split
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div>
              <span className="text-gray-500">Project:</span>{' '}
              <span className="font-medium text-gray-900">
                {entry.project.projectCode} - {entry.project.name}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Location:</span>{' '}
              <span className="font-medium text-gray-900">
                {entry.workplace.workplaceCode}
              </span>
            </div>
          </div>

          {entry.notes && (
            <div className="mt-2 text-sm text-gray-600">
              📝 {entry.notes}
            </div>
          )}
        </div>

        <div className="text-right ml-4">
          {getStatusBadge(entry.status)}
          <div className="text-xl font-bold text-primary-600 mt-2">
            {(entry.durationMinutes / 60).toFixed(1)}h
          </div>
          <div className="text-xs text-gray-500">
            {entry.durationMinutes} min
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper functions
function groupByDate(entries: TimeEntry[]) {
  return entries.reduce((groups, entry) => {
    const date = entry.entryDate;
    if (!groups[date]) groups[date] = [];
    groups[date].push(entry);
    return groups;
  }, {} as Record<string, TimeEntry[]>);
}

function groupByProject(entries: TimeEntry[]) {
  return entries.reduce((groups, entry) => {
    const key = `${entry.project.projectCode} - ${entry.project.name}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(entry);
    return groups;
  }, {} as Record<string, TimeEntry[]>);
}

function formatGroupDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
