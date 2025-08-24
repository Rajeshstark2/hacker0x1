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
      .then(data => {
        // Handle both direct array and object with certificates property
        const certificatesData = data.certificates || data || [];
        setCertificates(certificatesData);
      })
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

  let filtered = certificates.filter(c => {
    const userName = c.userName || c.user || '';
    const courseName = c.courseName || c.course || '';
    const certId = c.certificateNumber || c.certificateId || '';
    const status = c.isActive !== undefined ? (c.isActive ? 'valid' : 'revoked') : (c.status || 'valid');

    return (filter === 'All' || status === filter) &&
      (userName.toLowerCase().includes(search.toLowerCase()) ||
       courseName.toLowerCase().includes(search.toLowerCase()) ||
       certId.toLowerCase().includes(search.toLowerCase()));
  });
  filtered = filtered.sort((a, b) => {
    if (sort === 'issuedAt') {
      const dateA = new Date(a.issuedDate || a.issuedAt || 0);
      const dateB = new Date(b.issuedDate || b.issuedAt || 0);
      return dateB.getTime() - dateA.getTime();
    }
    if (sort === 'user') {
      const userA = a.userName || a.user || '';
      const userB = b.userName || b.user || '';
      return userA.localeCompare(userB);
    }
    return 0;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold section-header">Certificates</h2>
        <button onClick={() => openModal()} className="bg-cyber-green text-black px-4 py-2 rounded-lg font-mono font-bold shadow hover:bg-cyber-green/80 transition">Add New Certificate</button>
      </div>
      <div className="bg-[#2C2C2C] rounded-xl shadow-lg p-4 border border-cyber-green/30">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" placeholder="Search certificates..." />
          <select value={filter} onChange={e => setFilter(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono">
            <option value="All">Status: All</option>
            <option value="valid">Valid</option>
            <option value="revoked">Revoked</option>
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono">
            <option value="issuedAt">Sort: Issued Date</option>
            <option value="user">Sort: User</option>
          </select>
        </div>
        {loading ? (
          <div className="text-cyber-green font-mono py-8 text-center">Loading certificates...</div>
        ) : (
          <div className="overflow-x-auto rounded-lg">
            <div className="min-w-[600px]">
              <table className="w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-cyber-green">
                  <th className="px-4 py-3 text-left">User</th>
                  <th className="px-4 py-3 text-left">Course</th>
                  <th className="px-4 py-3 text-center">Issued At</th>
                  <th className="px-4 py-3 text-center">Certificate ID</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(cert => {
                  const userName = cert.userName || cert.user || 'N/A';
                  const courseName = cert.courseName || cert.course || 'N/A';
                  const issuedDate = cert.issuedDate || cert.issuedAt;
                  const certId = cert.certificateNumber || cert.certificateId || 'N/A';
                  const status = cert.isActive !== undefined ? (cert.isActive ? 'valid' : 'revoked') : (cert.status || 'valid');

                  return (
                    <tr key={cert._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                      <td className="px-4 py-3 font-medium text-cyber-green">{userName}</td>
                      <td className="px-4 py-3">{courseName}</td>
                      <td className="px-4 py-3 text-center">{issuedDate ? new Date(issuedDate).toLocaleDateString() : 'N/A'}</td>
                      <td className="px-4 py-3 text-center font-mono text-sm">{certId}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-lg font-mono text-xs ${
                          status === 'valid'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center space-x-2">
                        <button onClick={() => openModal(cert)} className="text-cyber-green hover:text-cyber-green/80 font-mono">Edit</button>
                        <button onClick={() => setConfirmDelete(cert._id)} className="text-red-400 hover:text-red-300 font-mono">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}
        {error && <div className="text-red-400 mt-4 font-mono bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</div>}
      </div>
      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-cyber-green mb-4">{editId ? 'Edit Certificate' : 'Add New Certificate'}</h3>
            <label className="block text-cyber-green mb-1 font-mono">User</label>
            <input {...register('user', { required: true })} className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" />
            {errors.user && <div className="text-red-400 mb-2 font-mono">User is required</div>}
            <label className="block text-cyber-green mb-1 font-mono">Course</label>
            <input {...register('course', { required: true })} className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" />
            {errors.course && <div className="text-red-400 mb-2 font-mono">Course is required</div>}
            <label className="block text-cyber-green mb-1 font-mono">Issued At</label>
            <input type="date" {...register('issuedAt', { required: true })} className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" />
            {errors.issuedAt && <div className="text-red-400 mb-2 font-mono">Issued date is required</div>}
            <label className="block text-cyber-green mb-1 font-mono">Certificate ID</label>
            <input {...register('certificateId', { required: true })} className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" />
            {errors.certificateId && <div className="text-red-400 mb-2 font-mono">Certificate ID is required</div>}
            <label className="block text-cyber-green mb-1 font-mono">Status</label>
            <select {...register('status', { required: true })} className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green">
              <option value="valid">Valid</option>
              <option value="revoked">Revoked</option>
            </select>
            <div className="flex gap-2 mt-6">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-gray-700 text-white font-mono hover:bg-gray-800 transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-cyber-green text-black font-mono font-bold hover:bg-cyber-green/80 transition-colors">{editId ? 'Save' : 'Add'}</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </form>
        </div>
      )}
      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-[#2C2C2C] border border-red-400/50 rounded-xl p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="text-xl text-red-400 font-bold mb-4 font-mono">Delete Certificate?</div>
            <div className="mb-6 text-white font-mono">This action cannot be undone.</div>
            <div className="flex justify-center gap-4">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded-lg bg-gray-700 text-white font-mono hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 rounded-lg bg-red-500 text-white font-mono font-bold hover:bg-red-700 transition-colors">Delete</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
