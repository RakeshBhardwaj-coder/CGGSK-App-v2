import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.js';

function AdminRegistrations({ courses = [] }) {
  const [registrations, setRegistrations] = useState([]);
  const [rulesConfig, setRulesConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReg, setSelectedReg] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const [regSnap, rulesSnap] = await Promise.all([
        getDocs(collection(db, 'registrations')),
        getDoc(doc(db, 'settings', 'registrationRules')),
      ]);

      const list = regSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));

      setRegistrations(list);
      if (rulesSnap.exists()) {
        setRulesConfig(rulesSnap.data());
      }
    } catch (err) {
      console.error('Error fetching registrations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleOpenView = (reg, startInEdit = false) => {
    setSelectedReg(reg);
    setEditForm({ ...reg });
    setEditMode(startInEdit);
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      alert('Photo size 1 MB se kam honi chahiye.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditForm((prev) => ({ ...prev, photoDataUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm?.id) return;
    try {
      setSaving(true);
      const { id, ...rest } = editForm;
      const updatedPayload = {
        ...rest,
        updatedAt: new Date().toISOString(),
        updatedBy: 'admin',
      };
      await updateDoc(doc(db, 'registrations', id), updatedPayload);
      const updatedRecord = { id, ...updatedPayload };
      setRegistrations((prev) => prev.map((r) => (r.id === id ? updatedRecord : r)));
      setSelectedReg(updatedRecord);
      setEditMode(false);
      alert('Registration details successfully updated!');
    } catch (err) {
      console.error('Error updating registration:', err);
      alert('Update karne mein error aayi: ' + (err?.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (reg) => {
    if (!window.confirm(`Kya aap "${reg.studentFullName || 'is student'}" ka registration delete karna chahte hain?`)) return;
    try {
      await deleteDoc(doc(db, 'registrations', reg.id));
      setRegistrations((prev) => prev.filter((r) => r.id !== reg.id));
      if (selectedReg?.id === reg.id) {
        setSelectedReg(null);
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Delete karne mein error aayi.');
    }
  };

  const filtered = registrations.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (r.studentFullName || '').toLowerCase().includes(q) ||
      (r.accountEmail || '').toLowerCase().includes(q) ||
      (r.yourEmail || '').toLowerCase().includes(q) ||
      (r.phoneNumber || '').toLowerCase().includes(q) ||
      (r.aadhaarNumber || '').toLowerCase().includes(q) ||
      (r.courseSelection || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px', color: '#4f46e5', fontWeight: 'bold' }}>
        Loading Student Registrations...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
      {/* Detail / Edit Modal */}
      {selectedReg && (
        <div style={{
          background: '#fff',
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingBottom: '14px', borderBottom: '1px solid #e2e8f0', marginBottom: '20px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
                {editMode ? 'Edit Student Registration (Admin Full Access)' : 'Student Registration Details'}
              </h3>
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Ref: {selectedReg.referenceId || selectedReg.id} • Account: {selectedReg.accountEmail || '—'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!editMode && (
                <>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#1e293b', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                  >
                    <i className="fa-solid fa-print" style={{ marginRight: '6px' }}></i>Print
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#4f46e5', color: '#fff', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                  >
                    <i className="fa-solid fa-pen" style={{ marginRight: '6px' }}></i>Edit All Fields
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => { setSelectedReg(null); setEditMode(false); }}
                style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
              >
                Close ✕
              </button>
            </div>
          </div>

          {editMode && editForm ? (
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Student's Full Name / छात्र का पूरा नाम</label>
                  <input type="text" value={editForm.studentFullName || ''} onChange={(e) => handleEditChange('studentFullName', e.target.value)} style={inputStyle} required />
                </div>
                <div>
                  <label style={labelStyle}>Father's Name / पिता का नाम</label>
                  <input type="text" value={editForm.fatherName || ''} onChange={(e) => handleEditChange('fatherName', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Mother's Name / माता का नाम</label>
                  <input type="text" value={editForm.motherName || ''} onChange={(e) => handleEditChange('motherName', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Aadhaar Number / आधार नंबर</label>
                  <input type="text" value={editForm.aadhaarNumber || ''} onChange={(e) => handleEditChange('aadhaarNumber', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Date of Birth (DOB) / जन्म तारीख</label>
                  <input type="date" value={editForm.dob || ''} onChange={(e) => handleEditChange('dob', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Gender / लिंग</label>
                  <select value={editForm.gender || ''} onChange={(e) => handleEditChange('gender', e.target.value)} style={inputStyle}>
                    <option value="">Select Gender</option>
                    <option value="Male / पुरुष">Male / पुरुष</option>
                    <option value="Female / महिला">Female / महिला</option>
                    <option value="Other / अन्य">Other / अन्य</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Phone Number / फोन नंबर</label>
                  <input type="text" value={editForm.phoneNumber || ''} onChange={(e) => handleEditChange('phoneNumber', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Parent's Number / घर का फोन नंबर</label>
                  <input type="text" value={editForm.parentPhoneNumber || ''} onChange={(e) => handleEditChange('parentPhoneNumber', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Your E-mail / आपका ई-मेल</label>
                  <input type="email" value={editForm.yourEmail || ''} onChange={(e) => handleEditChange('yourEmail', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>PAN Number / पैन नंबर</label>
                  <input type="text" value={editForm.panNumber || ''} onChange={(e) => handleEditChange('panNumber', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Course Selection / कोर्स चुनें</label>
                  <input
                    type="text"
                    list="admin-course-options"
                    value={editForm.courseSelection || ''}
                    onChange={(e) => handleEditChange('courseSelection', e.target.value)}
                    style={inputStyle}
                  />
                  <datalist id="admin-course-options">
                    {courses.map((c) => (
                      <option key={c.id} value={c.title} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label style={labelStyle}>Date / दिनांक</label>
                  <input type="date" value={editForm.registrationDate || ''} onChange={(e) => handleEditChange('registrationDate', e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select value={editForm.status || 'Submitted'} onChange={(e) => handleEditChange('status', e.target.value)} style={inputStyle}>
                    <option value="Submitted">Submitted</option>
                    <option value="Verified">Verified</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Address / पूरा पता</label>
                <textarea rows={2} value={editForm.address || ''} onChange={(e) => handleEditChange('address', e.target.value)} style={inputStyle} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                {editForm.photoDataUrl && (
                  <img src={editForm.photoDataUrl} alt="Student" style={{ width: '80px', height: '96px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                )}
                <div>
                  <label style={labelStyle}>Update Student Photo (Max 1 MB)</label>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setEditMode(false)} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', fontWeight: '600' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', background: '#4f46e5', color: '#fff', cursor: 'pointer', fontWeight: '700' }}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: '20px' }}>
                <div style={{ flex: 1, minWidth: '260px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  <DetailCell label="Timestamp" value={selectedReg.timestamp ? new Date(selectedReg.timestamp).toLocaleString('en-IN') : '—'} />
                  <DetailCell label="Account Email" value={selectedReg.accountEmail} />
                  <DetailCell label="Student's Full Name" value={selectedReg.studentFullName} highlight />
                  <DetailCell label="Course Selection" value={selectedReg.courseSelection} highlight />
                  <DetailCell label="Father's Name" value={selectedReg.fatherName} />
                  <DetailCell label="Mother's Name" value={selectedReg.motherName} />
                  <DetailCell label="Aadhaar Number" value={selectedReg.aadhaarNumber} />
                  <DetailCell label="Date of Birth (DOB)" value={selectedReg.dob} />
                  <DetailCell label="Gender" value={selectedReg.gender} />
                  <DetailCell label="Phone Number" value={selectedReg.phoneNumber} />
                  <DetailCell label="Parent's Number" value={selectedReg.parentPhoneNumber} />
                  <DetailCell label="Your E-mail" value={selectedReg.yourEmail} />
                  <DetailCell label="PAN Number" value={selectedReg.panNumber || '—'} />
                  <DetailCell label="Date / दिनांक" value={selectedReg.registrationDate} />
                  <DetailCell label="Status" value={selectedReg.status || 'Submitted'} />
                </div>

                <div style={{ width: '130px', textAlign: 'center', flexShrink: 0 }}>
                  {selectedReg.photoDataUrl ? (
                    <img src={selectedReg.photoDataUrl} alt="Student" style={{ width: '120px', height: '145px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #cbd5e1' }} />
                  ) : (
                    <div style={{ width: '120px', height: '145px', borderRadius: '10px', border: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>
                      No Photo
                    </div>
                  )}
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>Student Photo</div>
                </div>
              </div>

              <div style={{ padding: '12px 14px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>Address / पूरा पता</div>
                <div style={{ fontSize: '14px', color: '#0f172a' }}>{selectedReg.address || '—'}</div>
              </div>

              {rulesConfig?.rules?.length > 0 && (
                <div style={{ padding: '14px 18px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fafafa' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#0f172a' }}>{rulesConfig.title || 'Rules & Conditions'}</h4>
                  <ol style={{ margin: '0 0 0 18px', padding: 0, fontSize: '12.5px', color: '#334155', lineHeight: '1.6' }}>
                    {rulesConfig.rules.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Registrations List */}
      <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '22px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ margin: '0 0 4px 0', fontSize: '19px', color: '#0f172a' }}>
              Student Registrations ({filtered.length})
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
              View full details, edit any student field, or print registration records.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone, course..."
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', minWidth: '230px' }}
            />
            <button
              type="button"
              onClick={fetchRegistrations}
              style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
            >
              <i className="fa-solid fa-rotate-right"></i> Refresh
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
            Koi registration record nahi mila.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={thStyle}>Photo</th>
                  <th style={thStyle}>Student Name</th>
                  <th style={thStyle}>Course</th>
                  <th style={thStyle}>Phone / Email</th>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((reg) => (
                  <tr key={reg.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}>
                      {reg.photoDataUrl ? (
                        <img src={reg.photoDataUrl} alt={reg.studentFullName} style={{ width: '40px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                      ) : (
                        <div style={{ width: '40px', height: '48px', borderRadius: '6px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                          <i className="fa-solid fa-user"></i>
                        </div>
                      )}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: '700', color: '#0f172a' }}>{reg.studentFullName}</div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>S/o {reg.fatherName || '—'}</div>
                    </td>
                    <td style={tdStyle}>
                      <span style={{ display: 'inline-block', padding: '3px 9px', borderRadius: '999px', background: '#eef2ff', color: '#4f46e5', fontWeight: '600', fontSize: '12px' }}>
                        {reg.courseSelection || '—'}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: '600', color: '#1e293b' }}>{reg.phoneNumber}</div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>{reg.yourEmail || reg.accountEmail}</div>
                    </td>
                    <td style={tdStyle}>
                      <div>{reg.registrationDate || '—'}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{reg.referenceId || ''}</div>
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        background: reg.status === 'Approved' || reg.status === 'Verified' ? '#dcfce7' : reg.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                        color: reg.status === 'Approved' || reg.status === 'Verified' ? '#15803d' : reg.status === 'Rejected' ? '#b91c1c' : '#b45309'
                      }}>
                        {reg.status || 'Submitted'}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenView(reg, false)}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', color: '#1e293b', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                        >
                          See Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenView(reg, true)}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: '#4f46e5', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(reg)}
                          style={{ padding: '6px 9px', borderRadius: '6px', border: 'none', background: '#fee2e2', color: '#dc2626', cursor: 'pointer', fontSize: '12px' }}
                          title="Delete"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailCell({ label, value, highlight = false }) {
  return (
    <div style={{
      padding: '8px 11px',
      borderRadius: '8px',
      background: highlight ? '#eef2ff' : '#f8fafc',
      border: `1px solid ${highlight ? '#c7d2fe' : '#e2e8f0'}`
    }}>
      <div style={{ fontSize: '10.5px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '2px' }}>{label}</div>
      <div style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', wordBreak: 'break-word' }}>{value || '—'}</div>
    </div>
  );
}

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: '#334155', marginBottom: '4px' };
const inputStyle = { width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13.5px', boxSizing: 'border-box' };
const thStyle = { padding: '10px 12px', fontSize: '12px', color: '#475569', fontWeight: '700', textTransform: 'uppercase' };
const tdStyle = { padding: '12px', verticalAlign: 'middle' };

export default AdminRegistrations;
