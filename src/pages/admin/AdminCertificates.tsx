import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';

const initialForm = {
  user: '',
  course: '',
  issuedAt: '',
  certificateId: '',
  status: 'valid',
};

export default function AdminCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('issuedAt');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: initialForm });
  const { fetchWithAuth } = useAuth();

  useEffect(() => {
    setLoading(true);
    fetchWithAuth('/api/certificates')
      .then(res => res.json())
      .then(data => setCertificates(data))
      .catch(() => setError('Failed to load certificates'))
      .finally(() => setLoading(false));
  }, [modalOpen, confirmDelete]);

  const openModal = (cert = null) => {
    setEditId(cert?._id || null);
    if (cert) {
      reset(cert);
    } else {
      reset(initialForm);
    }
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setError('');
    try {
      if (editId) {
        await fetchWithAuth(`/api/certificates/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
      } else {
        await fetchWithAuth('/api/certificates', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
      }
      setModalOpen(false);
    } catch {
      setError('Failed to save certificate');
    }
  };

  const handleDelete = async (id) => {
    try {
      await fetchWithAuth(`/api/certificates/${id}`, {
        method: 'DELETE',
      });
      setConfirmDelete(null);
    } catch {
      setError('Failed to delete certificate');
    }
  };

  let filtered = certificates.filter(c =>
    (filter === 'All' || c.status === filter) &&
    (c.user.toLowerCase().includes(search.toLowerCase()) || c.course.toLowerCase().includes(search.toLowerCase()) || c.certificateId.toLowerCase().includes(search.toLowerCase()))
  );
  filtered = filtered.sort((a, b) => {
    if (sort === 'issuedAt') return new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime();
    if (sort === 'user') return a.user.localeCompare(b.user);
    return 0;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#39ff14]">Certificates</h2>
        <button onClick={() => openModal()} className="bg-[#39ff14] text-black px-4 py-2 rounded font-mono font-bold shadow hover:bg-[#00ffff] transition">Add New Certificate</button>
      </div>
      <div className="bg-[#232b39] rounded-lg shadow-lg p-4 border border-cyan-400">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)} className="bg-black border border-green-400 rounded px-3 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" placeholder="Search certificates..." />
          <select value={filter} onChange={e => setFilter(e.target.value)} className="bg-black border border-cyan-400 rounded px-3 py-2 text-cyan-400 font-mono">
            <option value="All">Status: All</option>
            <option value="valid">Valid</option>
            <option value="revoked">Revoked</option>
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} className="bg-black border border-cyan-400 rounded px-3 py-2 text-cyan-400 font-mono">
            <option value="issuedAt">Sort: Issued Date</option>
            <option value="user">Sort: User</option>
          </select>
        </div>
        {loading ? (
          <div className="text-cyan-400 font-mono">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-[#39ff14]">
                  <th className="px-4 py-2">User</th>
                  <th className="px-4 py-2">Course</th>
                  <th className="px-4 py-2">Issued At</th>
                  <th className="px-4 py-2">Certificate ID</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(cert => (
                  <tr key={cert._id} className="hover:bg-[#181f2a]">
                    <td className="px-4 py-2">{cert.user}</td>
                    <td className="px-4 py-2">{cert.course}</td>
                    <td className="px-4 py-2">{cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString() : ''}</td>
                    <td className="px-4 py-2">{cert.certificateId}</td>
                    <td className="px-4 py-2">{cert.status}</td>
                    <td className="px-4 py-2 space-x-2">
                      <button onClick={() => openModal(cert)} className="text-cyan-400 hover:text-[#39ff14]">Edit</button>
                      <button onClick={() => setConfirmDelete(cert._id)} className="text-red-400 hover:text-red-600">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
      </div>
      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-[#232b39] border border-green-400 rounded-lg p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-[#39ff14] mb-4">{editId ? 'Edit Certificate' : 'Add New Certificate'}</h3>
            <label className="block text-green-400 mb-1">User</label>
            <input {...register('user', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.user && <div className="text-red-400 mb-2">User is required</div>}
            <label className="block text-green-400 mb-1">Course</label>
            <input {...register('course', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.course && <div className="text-red-400 mb-2">Course is required</div>}
            <label className="block text-green-400 mb-1">Issued At</label>
            <input type="date" {...register('issuedAt', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.issuedAt && <div className="text-red-400 mb-2">Issued date is required</div>}
            <label className="block text-green-400 mb-1">Certificate ID</label>
            <input {...register('certificateId', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.certificateId && <div className="text-red-400 mb-2">Certificate ID is required</div>}
            <label className="block text-green-400 mb-1">Status</label>
            <select {...register('status', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono">
              <option value="valid">Valid</option>
              <option value="revoked">Revoked</option>
            </select>
            <div className="flex gap-2 mt-6">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded bg-[#39ff14] text-black font-mono font-bold hover:bg-[#00ffff]">{editId ? 'Save' : 'Add'}</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </form>
        </div>
      )}
      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-[#232b39] border border-red-400 rounded-lg p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="text-xl text-red-400 font-bold mb-4">Delete this certificate?</div>
            <div className="mb-6 text-white font-mono">This action cannot be undone.</div>
            <div className="flex justify-center gap-4">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 rounded bg-red-500 text-white font-mono font-bold hover:bg-red-700">Delete</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
