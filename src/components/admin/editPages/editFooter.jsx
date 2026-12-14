import React from 'react';
import './editFooter.css'; // Wahi common CSS use ki gayi hai taaki styling match kare

function EditFooter({ aboutData, setAboutData }) {
  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginBottom: '5px' }}>Footer & About Section Live Editor</h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>Neeche diye gaye footer layout mein text aur contact details ko asani se edit karein[cite: 7].</p>

      {/* Footer Preview Layout Container */}
      <div className="preview-info-wrapper" style={{ background: '#0f172a', color: '#fff', textAlign: 'left', padding: '30px', borderRadius: '12px' }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '25px' }}>
          
          {/* Column 1: Brand / Logo info */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>Column 1: Brand / Tagline</h4>
            
            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Organization Title</label>
              <input 
                type="text" 
                value={aboutData.title || ''} 
                onChange={(e) => setAboutData({ ...aboutData, title: e.target.value })} 
                placeholder="छत्तीसगढ़ ग्रामीण साधना केंद्र"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Tagline Description</label>
              <textarea 
                rows="2"
                value={aboutData.tagline || ''} 
                onChange={(e) => setAboutData({ ...aboutData, tagline: e.target.value })} 
                placeholder="आध्यात्मिक विकास और ग्रामीण साधना का प्रमाणिक एवं भरोसेमंद स्थान।"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569', fontFamily: 'inherit' }}
                required
              />
            </div>

            <div className="preview-info-field">
              <label style={{ color: '#cbd5e1' }}>YouTube Handle Badge</label>
              <input 
                type="text" 
                value={aboutData.youtubeHandle || ''} 
                onChange={(e) => setAboutData({ ...aboutData, youtubeHandle: e.target.value })} 
                placeholder="@cg-gramin-shadhna-kendra"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
              />
            </div>
          </div>

          {/* Column 2: Contact Details */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>Column 2: संपर्क विवरण (Contact)</h4>
            
            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Phone Number</label>
              <input 
                type="text" 
                value={aboutData.phone || ''} 
                onChange={(e) => setAboutData({ ...aboutData, phone: e.target.value })} 
                placeholder="+91 6268460284"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>WhatsApp Text & Number</label>
              <input 
                type="text" 
                value={aboutData.whatsapp || ''} 
                onChange={(e) => setAboutData({ ...aboutData, whatsapp: e.target.value })} 
                placeholder="+91 6268460284 (व्हाट्सएप)"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field">
              <label style={{ color: '#cbd5e1' }}>Timing Details</label>
              <input 
                type="text" 
                value={aboutData.timing || ''} 
                onChange={(e) => setAboutData({ ...aboutData, timing: e.target.value })} 
                placeholder="समय: सुबह 8:00 से रात्रि 9:00 तक"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>
          </div>

          {/* Column 3: Location */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>Column 3: स्थान (Location)</h4>
            
            <div className="preview-info-field">
              <label style={{ color: '#cbd5e1' }}>Address Details</label>
              <textarea 
                rows="4"
                value={aboutData.address || ''} 
                onChange={(e) => setAboutData({ ...aboutData, address: e.target.value })} 
                placeholder="छत्तीसगढ़ ग्रामीण साधना केंद्र, छत्तीसगढ़, भारत"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569', fontFamily: 'inherit' }}
                required
              />
            </div>
          </div>

        </div>

        {/* Footer Bottom Row (Copyright & Disclaimer) */}
        <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          <div className="preview-info-field">
            <label style={{ color: '#cbd5e1' }}>Copyright Text</label>
            <input 
              type="text" 
              value={aboutData.copyright || ''} 
              onChange={(e) => setAboutData({ ...aboutData, copyright: e.target.value })} 
              placeholder="© 2026 छत्तीसगढ़ ग्रामीण साधना केंद्र. सर्वाधिकार सुरक्षित।"
              style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
              required
            />
          </div>

          <div className="preview-info-field">
            <label style={{ color: '#cbd5e1' }}>Bottom Disclaimer Note</label>
            <input 
              type="text" 
              value={aboutData.disclaimerNote || ''} 
              onChange={(e) => setAboutData({ ...aboutData, disclaimerNote: e.target.value })} 
              placeholder="सभी साधनाएँ व्यक्तिगत मार्गदर्शन हेतु हैं।"
              style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
              required
            />
          </div>

        </div>

      </div>
    </div>
  );
}

export default EditFooter;