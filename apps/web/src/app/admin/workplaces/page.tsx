'use client';

import { useState, useEffect } from 'react';

interface Workplace {
  id: string;
  workplaceCode: string;
  name: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
}

export default function WorkplacesPage() {
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingWorkplace, setEditingWorkplace] = useState<Workplace | null>(null);

  useEffect(() => {
    fetchWorkplaces();
  }, []);

  const fetchWorkplaces = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/workplaces`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setWorkplaces(data.workplaces || []);
      }
    } catch (error) {
      console.error('Failed to fetch workplaces:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    const action = currentStatus ? 'deactivate' : 'activate';
    if (!confirm(`Are you sure you want to ${action} this workplace?`)) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/workplaces/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        fetchWorkplaces();
      }
    } catch (error) {
      console.error(`Failed to ${action} workplace:`, error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="text-gray-600">Loading workplaces...</div>
      </div>
    );
  }

  const activeWorkplaces = workplaces.filter(w => w.isActive);
  const inactiveWorkplaces = workplaces.filter(w => !w.isActive);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Workplaces</h2>
          <p className="text-gray-600">
            {activeWorkplaces.length} active, {inactiveWorkplaces.length} inactive
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium"
        >
          + Add Workplace
        </button>
      </div>

      {/* Workplaces Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workplaces.map((workplace) => (
          <div
            key={workplace.id}
            className={`bg-white rounded-lg shadow-sm p-6 border-2 ${
              workplace.isActive ? 'border-green-200' : 'border-gray-200'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="font-mono text-sm font-bold text-primary-600 mb-1">
                  {workplace.workplaceCode}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{workplace.name}</h3>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                workplace.isActive
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {workplace.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            {workplace.address && (
              <div className="flex items-start gap-2 text-sm text-gray-600 mb-4">
                <span>📍</span>
                <span>{workplace.address}</span>
              </div>
            )}

            <div className="flex gap-2 pt-4 border-t border-gray-100">
              <button
                onClick={() => setEditingWorkplace(workplace)}
                className="flex-1 px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded"
              >
                Edit
              </button>
              <button
                onClick={() => handleToggleStatus(workplace.id, workplace.isActive)}
                className={`flex-1 px-3 py-2 text-sm rounded ${
                  workplace.isActive
                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
              >
                {workplace.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {workplaces.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <div className="text-gray-400 text-5xl mb-4">📍</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No workplaces yet</h3>
          <p className="text-gray-500 mb-6">Create your first workplace to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-medium"
          >
            Create Workplace
          </button>
        </div>
      )}

      {/* Add Workplace Modal */}
      {showAddModal && (
        <WorkplaceModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchWorkplaces();
          }}
        />
      )}

      {/* Edit Workplace Modal */}
      {editingWorkplace && (
        <WorkplaceModal
          workplace={editingWorkplace}
          onClose={() => setEditingWorkplace(null)}
          onSuccess={() => {
            setEditingWorkplace(null);
            fetchWorkplaces();
          }}
        />
      )}
    </div>
  );
}

// Workplace Modal Component
function WorkplaceModal({
  workplace,
  onClose,
  onSuccess,
}: {
  workplace?: Workplace;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    name: workplace?.name || '',
    address: workplace?.address || '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      const url = workplace
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/admin/workplaces/${workplace.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/admin/workplaces`;

      const res = await fetch(url, {
        method: workplace ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Failed to ${workplace ? 'update' : 'create'} workplace`);
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-bold mb-4">
          {workplace ? 'Edit Workplace' : 'Add New Workplace'}
        </h3>

        {workplace && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <div className="text-sm text-gray-600">Workplace Code</div>
            <div className="font-mono font-bold text-primary-600">{workplace.workplaceCode}</div>
            <div className="text-xs text-gray-500 mt-1">Code cannot be changed</div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Workplace Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., Main Office"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address (Optional)
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              rows={3}
              placeholder="Street address, city, postal code..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : workplace ? 'Update' : 'Create'}
            </button>
          </div>
        </form>

        {!workplace && (
          <p className="text-xs text-gray-500 mt-4">
            Workplace code (e.g., LOC001) will be auto-generated
          </p>
        )}
      </div>
    </div>
  );
}
