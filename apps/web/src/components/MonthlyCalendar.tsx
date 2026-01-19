'use client';

import { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';

interface TimeEntry {
  id: string;
  entryDate: string;
  durationMinutes: number;
  status: string;
}

interface DayData {
  date: Date;
  totalHours: number;
  entriesCount: number;
  status: 'none' | 'pending' | 'approved' | 'mixed';
}

export default function MonthlyCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    fetchTimeEntries();
  }, [currentMonth]);

  const fetchTimeEntries = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      const startDate = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/time-entries?startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        setTimeEntries(data.entries || []);
      }
    } catch (error) {
      console.error('Failed to fetch time entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDayData = (date: Date): DayData => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayEntries = timeEntries.filter(e => e.entryDate === dateStr);

    const totalMinutes = dayEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const totalHours = totalMinutes / 60;

    let status: DayData['status'] = 'none';
    if (dayEntries.length > 0) {
      const statuses = dayEntries.map(e => e.status);
      if (statuses.every(s => s === 'APPROVED')) {
        status = 'approved';
      } else if (statuses.every(s => s === 'PENDING')) {
        status = 'pending';
      } else {
        status = 'mixed';
      }
    }

    return {
      date,
      totalHours,
      entriesCount: dayEntries.length,
      status,
    };
  };

  const goToPreviousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  // Generate calendar days
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getDayClassName = (dayData: DayData) => {
    const baseClass = 'min-h-24 p-2 border border-gray-200 cursor-pointer transition-colors ';
    
    if (!isSameMonth(dayData.date, currentMonth)) {
      return baseClass + 'bg-gray-50 text-gray-400';
    }

    if (isSameDay(dayData.date, new Date())) {
      return baseClass + 'bg-blue-50 border-blue-300 hover:bg-blue-100';
    }

    if (dayData.status === 'approved') {
      return baseClass + 'bg-green-50 hover:bg-green-100';
    } else if (dayData.status === 'pending') {
      return baseClass + 'bg-yellow-50 hover:bg-yellow-100';
    } else if (dayData.status === 'mixed') {
      return baseClass + 'bg-orange-50 hover:bg-orange-100';
    }

    return baseClass + 'bg-white hover:bg-gray-50';
  };

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between bg-white p-4 rounded-lg shadow-sm">
        <div className="flex items-center space-x-4">
          <h2 className="text-xl font-bold text-gray-900">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
          <button
            onClick={goToToday}
            className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
          >
            Today
          </button>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={goToPreviousMonth}
            className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 rounded"
          >
            ← Previous
          </button>
          <button
            onClick={goToNextMonth}
            className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 rounded"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {/* Week day headers */}
        <div className="grid grid-cols-7 bg-gray-100 border-b border-gray-200">
          {weekDays.map(day => (
            <div key={day} className="p-3 text-center font-semibold text-gray-700 text-sm">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Loading calendar...
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {calendarDays.map((day) => {
              const dayData = getDayData(day);
              return (
                <div
                  key={day.toISOString()}
                  className={getDayClassName(dayData)}
                  onClick={() => setSelectedDate(day)}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium">
                      {format(day, 'd')}
                    </span>
                    {dayData.entriesCount > 0 && (
                      <span className="text-xs bg-gray-200 px-1.5 py-0.5 rounded">
                        {dayData.entriesCount}
                      </span>
                    )}
                  </div>

                  {dayData.totalHours > 0 && (
                    <div className="space-y-1">
                      <div className="text-lg font-bold text-gray-900">
                        {dayData.totalHours.toFixed(1)}h
                      </div>
                      {dayData.status === 'pending' && (
                        <div className="text-xs text-yellow-600">Pending</div>
                      )}
                      {dayData.status === 'approved' && (
                        <div className="text-xs text-green-600">✓ Approved</div>
                      )}
                      {dayData.status === 'mixed' && (
                        <div className="text-xs text-orange-600">Mixed</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="bg-white p-4 rounded-lg shadow-sm">
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-50 border border-blue-300"></div>
            <span>Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-50 border border-gray-200"></div>
            <span>Approved</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-50 border border-gray-200"></div>
            <span>Pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-50 border border-gray-200"></div>
            <span>Mixed Status</span>
          </div>
        </div>
      </div>

      {/* Selected date modal (simple popup) */}
      {selectedDate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">
                {format(selectedDate, 'MMMM d, yyyy')}
              </h3>
              <button
                onClick={() => setSelectedDate(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {getDayData(selectedDate).totalHours > 0 ? (
                <>
                  <div className="text-gray-600">
                    <strong>{getDayData(selectedDate).totalHours.toFixed(2)}</strong> hours logged
                  </div>
                  <div className="text-gray-600">
                    <strong>{getDayData(selectedDate).entriesCount}</strong> entries
                  </div>
                </>
              ) : (
                <div className="text-gray-500">No entries for this day</div>
              )}

              <div className="pt-4 space-y-2">
                <a
                  href={`/dashboard/new-entry?date=${format(selectedDate, 'yyyy-MM-dd')}`}
                  className="block w-full text-center px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700"
                >
                  Add Time Entry
                </a>
                {getDayData(selectedDate).totalHours > 0 && (
                  <a
                    href={`/dashboard/time-entries?date=${format(selectedDate, 'yyyy-MM-dd')}`}
                    className="block w-full text-center px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                  >
                    View Entries
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
