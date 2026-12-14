import React from 'react';
import './editAboutUs.css'; // Wahi common CSS use ki gayi hai taaki styling match kare

function EditAboutUs({ aboutData, setAboutData }) {
  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginBottom: '5px' }}>
        About Us & Section Live Editor
      </h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
        Yahan se aap website ke About Us section, YouTube banner aur contact details ko live edit kar sakte hain.
      </p>

      {/* Editor Layout Container */}
      <div className="preview-info-wrapper" style={{ background: '#0f172a', color: '#fff', textAlign: 'left', padding: '30px', borderRadius: '12px' }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px' }}>
          
          {/* Section 1: YouTube Banner Details */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>
              1. YouTube Banner Section
            </h4>
            
            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>YouTube Heading Title</label>
              <input 
                type="text" 
                value={aboutData.youtubeTitle || ''} 
                onChange={(e) => setAboutData({ ...aboutData, youtubeTitle: e.target.value })} 
                placeholder="हमारे आधिकारिक यूट्यूब चैनल से जुड़ें"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>YouTube Subtitle / Description</label>
              <input 
                type="text" 
                value={aboutData.youtubeSub || ''} 
                onChange={(e) => setAboutData({ ...aboutData, youtubeSub: e.target.value })} 
                placeholder="साधना की गुप्त जानकारी, मंत्र उच्चारण और लाइव सत्संग के लिए अभी सब्सक्राइब करें।"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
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
                required
              />
            </div>
          </div>

          {/* Section 2: Hamara Uddeshya (About Us Core) */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>
              2. हमारा उद्देश्य (Our Objective)
            </h4>
            
            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Badge / Subtitle Tag</label>
              <input 
                type="text" 
                value={aboutData.badgeText || ''} 
                onChange={(e) => setAboutData({ ...aboutData, badgeText: e.target.value })} 
                placeholder="छत्तीसगढ़ ग्रामीण साधना केंद्र"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Main Heading</label>
              <input 
                type="text" 
                value={aboutData.mainHeading || ''} 
                onChange={(e) => setAboutData({ ...aboutData, mainHeading: e.target.value })} 
                placeholder="हमारा उद्देश्य"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field">
              <label style={{ color: '#cbd5e1' }}>Objective Description Paragraph</label>
              <textarea 
                rows="3"
                value={aboutData.objectiveDesc || ''} 
                onChange={(e) => setAboutData({ ...aboutData, objectiveDesc: e.target.value })} 
                placeholder="छत्तीसगढ़ ग्रामीण साधना केंद्र का मुख्य लक्ष्य ग्रामीण एवं प्राचीन शास्त्रों व वैदिक साधनाओं को बिना किसी अंधविश्वास के, सही व प्रमाणिक विधि से साधकों तक पहुँचाना है।"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569', fontFamily: 'inherit' }}
                required
              />
            </div>
          </div>

          {/* Section 3: Contact & Guruji Info */}
          <div>
            <h4 style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>
              3. सीधे गुरुजी से संपर्क (Contact Section)
            </h4>
            
            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Contact Heading</label>
              <input 
                type="text" 
                value={aboutData.contactHeading || ''} 
                onChange={(e) => setAboutData({ ...aboutData, contactHeading: e.target.value })} 
                placeholder="सीधे गुरुजी से संपर्क करें"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field" style={{ marginBottom: '12px' }}>
              <label style={{ color: '#cbd5e1' }}>Contact Subtext</label>
              <input 
                type="text" 
                value={aboutData.contactSubtext || ''} 
                onChange={(e) => setAboutData({ ...aboutData, contactSubtext: e.target.value })} 
                placeholder="यदि आपको सही साधना चुनने में मार्गदर्शन चाहिए या कोई प्रश्न है, तो तुरंत फोन या व्हाट्सएप करें।"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>

            <div className="preview-info-field">
              <label style={{ color: '#cbd5e1' }}>Phone / WhatsApp Number</label>
              <input 
                type="text" 
                value={aboutData.phone || ''} 
                onChange={(e) => setAboutData({ ...aboutData, phone: e.target.value })} 
                placeholder="+91 6268460284"
                style={{ background: '#1e293b', color: '#fff', border: '1px solid #475569' }}
                required
              />
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default EditAboutUs;