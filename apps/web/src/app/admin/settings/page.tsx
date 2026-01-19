'use client';

import { useState, useEffect } from 'react';

interface WorkingHourRule {
  id: string;
  hourType: 'DAY' | 'EVENING' | 'NIGHT';
  startTime: string;
  endTime: string;
  multiplier: number;
}

export default function SettingsPage() {
  const [rules, setRules] = useState<WorkingHourRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const token = localStorage.getItem('token');
      // Note: This endpoint needs to be created in the backend
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/working-hours`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setRules(data.rules || getDefaultRules());
      } else {
        setRules(getDefaultRules());
      }
    } catch (error) {
      console.error('Failed to fetch rules:', error);
      setRules(getDefaultRules());
    } finally {
      setLoading(false);
    }
  };

  const getDefaultRules = (): WorkingHourRule[] => [
    { id: '1', hourType: 'DAY', startTime: '06:00', endTime: '18:00', multiplier: 1.0 },
    { id: '2', hourType: 'EVENING', startTime: '18:00', endTime: '22:00', multiplier: 1.15 },
    { id: '3', hourType: 'NIGHT', startTime: '22:00', endTime: '06:00', multiplier: 1.5 },
  ];

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/working-hours`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ rules }),
      });

      if (res.ok) {
        setMessage('Working hours saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      setMessage('Error: Failed to save working hours');
    } finally {
      setSaving(false);
    }
  };

  const updateRule = (id: string, field: string, value: string | number) => {
    setRules(rules.map(rule =>
      rule.id === id ? { ...rule, [field]: value } : rule
    ));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="text-gray-600">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Working Hours Configuration</h2>
        <p className="text-gray-600">Define time ranges for different hour types and compensation rates</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${
          message.includes('Error') 
            ? 'bg-red-50 border border-red-200 text-red-700'
            : 'bg-green-50 border border-green-200 text-green-700'
        }`}>
          {message}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
        {rules.map((rule) => (
          <div key={rule.id} className="border-l-4 border-primary-500 pl-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {rule.hourType === 'DAY' && '☀️ Day Hours'}
                {rule.hourType === 'EVENING' && '🌆 Evening Hours'}
                {rule.hourType === 'NIGHT' && '🌙 Night Hours'}
              </h3>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                {rule.multiplier}× compensation
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  value={rule.startTime}
                  onChange={(e) => updateRule(rule.id, 'startTime', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  value={rule.endTime}
                  onChange={(e) => updateRule(rule.id, 'endTime', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Multiplier
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="1"
                  max="3"
                  value={rule.multiplier}
                  onChange={(e) => updateRule(rule.id, 'multiplier', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="mt-3 text-sm text-gray-600">
              Hours worked between {rule.startTime} and {rule.endTime} will be compensated at {rule.multiplier}× rate
            </div>
          </div>
        ))}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-semibold text-yellow-900 mb-2">⚠️ Important Notes:</h4>
        <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
          <li>Night hours can cross midnight (e.g., 22:00 to 06:00)</li>
          <li>Changes will apply to all new time entries</li>
          <li>Existing entries will keep their original calculations</li>
          <li>Time ranges should not overlap significantly</li>
        </ul>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>
    </div>
  );
}
