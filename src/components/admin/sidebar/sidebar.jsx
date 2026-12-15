import React from 'react';
import { useNavigate } from 'react-router-dom';
import ActiveUser from '../ActiveUsers/ActiveUsers'; // 👈 ActiveUser component import kiya
import './sidebar.css';

function Sidebar({ 
  activeSection, 
  setActiveSection, 
  sidebarOpen, 
  setSidebarOpen, 
  currentUser, 
  handleSignOut,
  activeUsersList = [] // 👈 Active users ki array (e.g. [{ name: 'Rahul' }, { name: 'Priya' }])
}) {
  const navigate = useNavigate();

  return (
    <>
      {sidebarOpen && <div className="admin-backdrop" onClick={() => setSidebarOpen(false)} />}
      
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="admin-brand-mark"><img src='/logo.png' alt="Logo" /></div>
            <div className="admin-brand-name">CG GRAMIN SADHNA<small>ADMIN PORTAL</small></div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="admin-sidebar-close-btn">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div>
          <div className="admin-nav-label">WORKSPACE</div>
          <nav className="admin-nav">
            <button className={activeSection === 'overview' ? 'active' : ''} onClick={() => { setActiveSection('overview'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-tachograph-digital"></i> Dashboard
            </button>
            <button 
              className={activeSection === 'users' ? 'active' : ''} 
              onClick={() => { setActiveSection('users'); setSidebarOpen(false); }}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <span>
                <i className="fa-solid fa-users" style={{ marginRight: '8px' }}></i> Users
              </span>
              <span style={{
                backgroundColor: '#22c55e',
                color: '#fff',
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                fontWeight: 'bold'
              }}>
                {activeUsersList.length}
              </span>
            </button>
            <button className={activeSection === 'categories' ? 'active' : ''} onClick={() => { setActiveSection('categories'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-layer-group"></i> Categories
            </button>
            <button className={activeSection === 'courses' ? 'active' : ''} onClick={() => { setActiveSection('courses'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-book-open"></i> Courses & Sadhna
            </button>
            <button className={activeSection === 'purchased' ? 'active' : ''} onClick={() => { setActiveSection('purchased'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-receipt"></i> Purchased Orders
            </button>
            <button className={activeSection === 'posts' ? 'active' : ''} onClick={() => { setActiveSection('posts'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-bullhorn"></i> Posts & Updates
            </button>
            <button className={activeSection === 'registrations' ? 'active' : ''} onClick={() => { setActiveSection('registrations'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-id-card"></i> Registrations
            </button>
            <button className={activeSection === 'rules' ? 'active' : ''} onClick={() => { setActiveSection('rules'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-scale-balanced"></i> Rules & Conditions
            </button>
            <button className={activeSection === 'editPages' ? 'active' : ''} onClick={() => { setActiveSection('editPages'); setSidebarOpen(false); }}>
              <i className="fa-solid fa-pen-to-square"></i> Edit Pages
            </button>
          </nav>
        </div>

        {/* 🌟 Active Users List Section */}
        <div style={{ marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
          <ActiveUser activeUsers={activeUsersList} />
        </div>

        <div>
          <div className="admin-nav-label">WEBSITE</div>
          <nav className="admin-nav">
            <button onClick={() => navigate('/')}><i className="fa-solid fa-arrow-up-right-from-square"></i> View Website</button>
            <button onClick={handleSignOut}><i className="fa-solid fa-right-from-bracket"></i> Sign out</button>
          </nav>
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'A'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <strong>{currentUser?.email || 'Loading...'}</strong>
              <small style={{ color: '#22c55e', fontWeight: 'bold', display: 'block' }}>● Online</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;