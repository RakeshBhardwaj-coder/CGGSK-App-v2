import React from 'react';
import { useNavigate } from 'react-router-dom';
import './navbar.css';

function Navbar({ activeSection, setActiveSection, setSidebarOpen, currentUser, handleSignOut, loading }) {
  const navigate = useNavigate();

  const handleWebsiteView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate('/');
  };

  return (
    <header className="admin-topbar">
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <button 
          className="admin-btn admin-btn-line admin-mobile-toggle" 
          onClick={() => setSidebarOpen && setSidebarOpen(true)}
          type="button"
        >
          <i className="fa-solid fa-bars"></i>
        </button>
        
        <div>
          {/* Breadcrumb Links */}
          <div className="admin-crumb">
            <span 
              className="crumb-link" 
              onClick={() => setActiveSection && setActiveSection('overview')}
              style={{ cursor: 'pointer' }}
            >
              Workspace
            </span> 
            {' / '}
            <span>{(activeSection || 'overview').toUpperCase()}</span>
          </div>

          <h1 className="admin-page-title">
            {activeSection === 'overview' ? 'Dashboard Overview' : 
             activeSection === 'courses' ? 'Manage Courses' : 
             activeSection === 'categories' ? 'Manage Categories' : 
             activeSection === 'users' ? 'Manage Users' :
             activeSection === 'purchased' ? 'Manage Purchases' : 
             activeSection === 'posts' ? 'Manage Posts & Email' :
             activeSection === 'registrations' ? 'Manage Registrations' :
             activeSection === 'rules' ? 'Rules & Conditions' :
             activeSection === 'editPages' ? 'Edit Website Pages' : 'Dashboard'}
          </h1>
        </div>
      </div>

      <div className="admin-top-actions">
        {loading ? (
          <div className="admin-email-badge" style={{ color: '#64748b', fontSize: '12px' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ color: '#4f46e5', marginRight: '6px' }}></i>
            <span>Loading...</span>
          </div>
        ) : currentUser ? (
          <>
            {/* Logged in User Name & Email Badge */}
            <div className="admin-email-badge" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: '1.2' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <i className="fa-solid fa-user-check" style={{ color: '#4f46e5' }}></i>
                <span style={{ fontWeight: '600', fontSize: '13px' }}>
                  {currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User'}
                </span>
              </div>
              <span style={{ fontSize: '11px', color: '#64748b', paddingLeft: '20px' }}>
                {currentUser?.email || ''}
              </span>
            </div>

            {/* Purchased / Orders Section Button */}
            <button 
              className={`admin-btn admin-btn-line ${activeSection === 'purchased' ? 'active' : ''}`}
              onClick={() => setActiveSection && setActiveSection('purchased')}
              title="Manage Purchases"
              type="button"
              style={{ cursor: 'pointer', zIndex: 10, color: activeSection === 'purchased' ? '#4f46e5' : 'inherit' }}
            >
              <i className="fa-solid fa-receipt"></i>
            </button>

            {/* View Website Button */}
            <button 
              className="admin-btn admin-btn-line" 
              onClick={handleWebsiteView} 
              title="View Website"
              type="button"
              style={{ cursor: 'pointer', zIndex: 10 }}
            >
              <i className="fa-solid fa-globe"></i>
            </button>

            {/* Sign Out Button */}
            <button 
              className="admin-btn admin-btn-line" 
              onClick={handleSignOut} 
              title="Sign out" 
              type="button"
              style={{ color: '#dc2626', cursor: 'pointer', zIndex: 10 }}
            >
              <i className="fa-solid fa-arrow-right-from-bracket"></i>
            </button>
          </>
        ) : null}
      </div>
    </header>
  );
}

export default Navbar;