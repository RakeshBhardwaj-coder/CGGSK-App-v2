import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase.js'; // Adjust path based on your setup
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import './users.css';

function Users() {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'users'));
      const list = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsersList(list);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching users:", err);
      setLoading(false);
    }
  };

  const handleRoleToggle = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (window.confirm(`Are you sure you want to change role to ${newRole}?`)) {
      try {
        await updateDoc(doc(db, 'users', userId), { role: newRole });
        fetchUsers();
      } catch (err) {
        console.error("Error updating role:", err);
      }
    }
  };

  if (loading) return <div style={{ padding: '30px', textAlign: 'center' }}>Loading Registered Users...</div>;

  return (
    <section className="admin-section active">
      <div className="admin-card panel" style={{ padding: '30px', background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
        <h3>Registered Platform Users ({usersList.length})</h3>
        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
          Here you can view everyone who signed up. Normal users cannot access this panel.
        </p>

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Email ID</th>
                <th>Role</th>
                <th>Joined Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {usersList.map((usr, idx) => (
                <tr key={usr.id}>
                  <td>{idx + 1}</td>
                  <td>{usr.email}</td>
                  <td>
                    <span className={`role-badge ${usr.role === 'admin' ? 'admin' : 'user'}`}>
                      {usr.role || 'user'}
                    </span>
                  </td>
                  <td>{usr.createdAt?.toDate ? usr.createdAt.toDate().toLocaleDateString() : 'N/A'}</td>
                  <td>
                    <button onClick={() => handleRoleToggle(usr.id, usr.role)} className="btn-toggle-role">
                      Toggle Role ({usr.role === 'admin' ? 'Make User' : 'Make Admin'})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default Users;