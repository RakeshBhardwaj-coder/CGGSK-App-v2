import React from 'react';
import './editHome.css';

function EditHome({ homeData, setHomeData }) {
  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginBottom: '5px' }}>Home Page Live Layout Editor</h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>Neeche diye gaye preview layout mein directly text badalkar aap home page ko design ke anusaar edit kar sakte hain[cite: 3].</p>

      {/* Live Preview Style Visual Editor Container */}
      <div className="preview-hero-wrapper">
        
        {/* Top Badge Input */}
        <div>
          <input 
            type="text" 
            value={homeData.badgeText} 
            onChange={(e) => setHomeData({ ...homeData, badgeText: e.target.value })} 
            placeholder="Badge Text (Jaise: छत्तीसगढ़ ग्रामीण साधना केंद्र...)"
            className="preview-badge-input"
            required
          />
        </div>

        {/* Main Title Input */}
        <div>
          <input 
            type="text" 
            value={homeData.mainTitle} 
            onChange={(e) => setHomeData({ ...homeData, mainTitle: e.target.value })} 
            placeholder="Main Title Heading..."
            className="preview-title-input"
            required
          />
        </div>

        {/* Highlight Text Input (Blue Sub-heading) */}
        <div>
          <input 
            type="text" 
            value={homeData.highlightText} 
            onChange={(e) => setHomeData({ ...homeData, highlightText: e.target.value })} 
            placeholder="Highlight Text (Blue Sub-heading)..."
            className="preview-highlight-input"
            required
          />
        </div>

        {/* Description Textarea */}
        <div>
          <textarea 
            rows="3" 
            value={homeData.description} 
            onChange={(e) => setHomeData({ ...homeData, description: e.target.value })} 
            placeholder="Description Paragraph..."
            className="preview-desc-textarea"
            required
          />
        </div>

      </div>

      {/* Social Media Links Section */}
      <h3 className="edit-section-heading-clean">Social Media Links Configuration</h3>
      <div className="preview-social-grid">
        
        <div className="preview-social-card" style={{ borderLeft: '4px solid #ef4444' }}>
          <label style={{ color: '#ef4444' }}>▶ YouTube Link</label>
          <input 
            type="url" 
            value={homeData.youtubeLink} 
            onChange={(e) => setHomeData({ ...homeData, youtubeLink: e.target.value })} 
            placeholder="https://youtube.com/..."
          />
        </div>

        <div className="preview-social-card" style={{ borderLeft: '4px solid #22c55e' }}>
          <label style={{ color: '#22c55e' }}>💬 WhatsApp Link</label>
          <input 
            type="url" 
            value={homeData.whatsappLink} 
            onChange={(e) => setHomeData({ ...homeData, whatsappLink: e.target.value })} 
            placeholder="https://whatsapp.com/..."
          />
        </div>

        <div className="preview-social-card" style={{ borderLeft: '4px solid #ec4899' }}>
          <label style={{ color: '#ec4899' }}>📸 Instagram Link</label>
          <input 
            type="url" 
            value={homeData.instagramLink} 
            onChange={(e) => setHomeData({ ...homeData, instagramLink: e.target.value })} 
            placeholder="https://instagram.com/..."
          />
        </div>

        <div className="preview-social-card" style={{ borderLeft: '4px solid #3b82f6' }}>
          <label style={{ color: '#3b82f6' }}>f Facebook Link</label>
          <input 
            type="url" 
            value={homeData.facebookLink} 
            onChange={(e) => setHomeData({ ...homeData, facebookLink: e.target.value })} 
            placeholder="https://facebook.com/..."
          />
        </div>

      </div>
    </div>
  );
}

export default EditHome;