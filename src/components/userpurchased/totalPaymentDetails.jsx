// src/components/purchased/CourseCard.jsx
import React from 'react';

export default function TotalPaymentDetails({ course, badgeText, badgeBg, badgeColor, buttonText, buttonBg, onActionClick }) {
  return (
    <div style={{ background: '#fff', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 2px 5px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: '160px', background: '#000', overflow: 'hidden' }}>
        <img src={course.imageUrl || 'https://via.placeholder.com/300x160'} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 'bold', color: badgeColor, background: badgeBg, padding: '2px 8px', borderRadius: '4px' }}>
            {course.categoryName}
          </span>
          <span style={{ fontSize: '11px', fontWeight: 'bold', color: badgeColor, background: badgeBg, padding: '2px 8px', borderRadius: '20px' }}>
            {badgeText}
          </span>
        </div>
        <h3 style={{ fontSize: '16px', color: '#1e293b', marginBottom: '10px' }}>{course.title}</h3>
        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px', flexGrow: 1 }}>
          {course.fullDescription ? `${course.fullDescription.slice(0, 90)}...` : 'No description available.'}
        </p>
        <button
          onClick={onActionClick}
          style={{ width: '100%', padding: '10px', background: buttonBg, color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}