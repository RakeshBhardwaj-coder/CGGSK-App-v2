import React from 'react';

function ActiveUser({ activeUsers = [] }) {
  return (
    <div className="active-users-widget" style={{ padding: '10px 15px', fontSize: '13px' }}>
      <div style={{ fontWeight: 'bold', color: '#64748b', marginBottom: '8px', fontSize: '11px', letterSpacing: '0.5px' }}>
        ACTIVE USERS ({activeUsers.length})
      </div>
      <div style={{ maxHeight: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {activeUsers.length > 0 ? (
          activeUsers.map((user, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ 
                width: '8px', 
                height: '8px', 
                backgroundColor: '#22c55e', 
                borderRadius: '50%',
                display: 'inline-block'
              }}></span>
              <span style={{ color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.name || user.email || 'Anonymous User'}
              </span>
            </div>
          ))
        ) : (
          <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>No active users right now</span>
        )}
      </div>
    </div>
  );
}

export default ActiveUser;