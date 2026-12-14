import React from 'react';
import './editProcess.css'; // Wahi CSS file use ki gayi hai taaki styling common aur clean rahe

function EditProcess({ processData, setProcessData, handleProcessItemChange }) {
  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginBottom: '5px' }}>Process Section Live Layout Editor</h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>Neeche live layout preview mein directly text aur cards ke data ko badalkar process section ko edit karein.</p>

      {/* Section Header Live Preview Container */}
      <div className="preview-process-wrapper">
        
        {/* Eyebrow Input */}
        <div>
          <input 
            type="text" 
            value={processData.eyebrow} 
            onChange={(e) => setProcessData({ ...processData, eyebrow: e.target.value })} 
            placeholder="✦ हमारी विशेषताएँ ✦"
            className="preview-process-eyebrow-input"
            required
          />
        </div>

        {/* Title & Highlight Row */}
        <div className="preview-process-title-row">
          <input 
            type="text" 
            value={processData.title} 
            onChange={(e) => setProcessData({ ...processData, title: e.target.value })} 
            placeholder="विश्वास और"
            className="preview-process-title-input"
            required
          />
          <input 
            type="text" 
            value={processData.highlight} 
            onChange={(e) => setProcessData({ ...processData, highlight: e.target.value })} 
            placeholder="मार्गदर्शन"
            className="preview-process-highlight-input"
            required
          />
        </div>

        {/* Description Textarea */}
        <div>
          <textarea 
            rows="2" 
            value={processData.description} 
            onChange={(e) => setProcessData({ ...processData, description: e.target.value })} 
            placeholder="आपकी आवश्यकताओं के अनुसार व्यक्तिगत मार्गदर्शन, प्रामाणिक पद्धति और पारदर्शी जानकारी।"
            className="preview-process-desc-textarea"
            required
          />
        </div>

      </div>

      {/* Process Cards Grid Layout (01 to 04) - Matching website design */}
      <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginTop: '25px', marginBottom: '15px', borderBottom: '2px solid #e2e8f0', paddingBottom: '8px' }}>
        Process Cards Configuration (01 to 04)
      </h3>
      
      <div className="preview-cards-grid">
        {processData.items.map((item, index) => (
          <div key={item.number} className="preview-card-box">
            
            <div className="preview-card-header">
              <span>{item.number}</span>
              <span style={{ fontSize: '18px' }}>{item.icon}</span>
            </div>

            <div className="preview-card-field">
              <label>Icon / Emoji</label>
              <input 
                type="text" 
                value={item.icon} 
                onChange={(e) => handleProcessItemChange(index, 'icon', e.target.value)}
                placeholder="🙏"
                required
              />
            </div>

            <div className="preview-card-field">
              <label>Title / Value</label>
              <input 
                type="text" 
                value={item.title} 
                onChange={(e) => handleProcessItemChange(index, 'title', e.target.value)}
                placeholder="100% या +91..."
                required
              />
            </div>

            <div className="preview-card-field">
              <label>Description</label>
              <input 
                type="text" 
                value={item.description} 
                onChange={(e) => handleProcessItemChange(index, 'description', e.target.value)}
                placeholder="व्यक्तिगत मार्गदर्शन"
                required
              />
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}

export default EditProcess;