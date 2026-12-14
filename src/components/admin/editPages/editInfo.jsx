import React from 'react';
import './editInfo.css';

const FALLBACK_CARDS = [
  {
    step: '01',
    icon: '📋',
    stepTag: 'Step 01 · पहले देखें',
    title: 'उपलब्ध साधनाएँ',
    subTitle: 'Listed Sadhna & Details',
    description: '',
    btnText: 'साधनाएँ देखें · View Sadhna',
    btnLink: '#sadhna'
  },
  {
    step: '02',
    icon: '🎧',
    stepTag: 'Step 02 · संपर्क करें',
    title: 'संपर्क विवरण',
    subTitle: 'Contact Details',
    description: '',
    btnText: 'Chat on WhatsApp',
    btnLink: 'https://wa.me/916268460284'
  },
  {
    step: '03',
    icon: '📄',
    stepTag: 'Step 03 · फॉर्म पूरा करें',
    title: 'पंजीकरण / संपर्क फॉर्म',
    subTitle: 'Registration & Contact Form',
    description: '',
    btnText: 'पंजीकरण फॉर्म खोलें • Open Form',
    btnLink: '/registration'
  }
];

function EditInfo({ infoData, setInfoData, handleInfoCardChange, handleMoveInfoCard }) {
  const cards = infoData?.cards?.length ? infoData.cards : FALLBACK_CARDS;

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1e293b', marginBottom: '5px' }}>Info Section Live Layout Editor</h2>
      <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
        Neeche live layout preview mein text aur 3no steps/cards (Step 01: Sadhna, Step 02: Contact Details, Step 03: Registration Form) ko asani se edit aur reorder karein.
      </p>

      {/* Header Live Preview Container */}
      <div className="preview-info-wrapper">
        
        {/* Badge Input */}
        <div>
          <input 
            type="text" 
            value={infoData.badgeText || ''} 
            onChange={(e) => setInfoData({ ...infoData, badgeText: e.target.value })} 
            placeholder="आसान प्रक्रिया • Easy information"
            className="preview-info-badge-input"
            required
          />
        </div>

        {/* Title Input */}
        <div>
          <input 
            type="text" 
            value={infoData.title || ''} 
            onChange={(e) => setInfoData({ ...infoData, title: e.target.value })} 
            placeholder="साधना से जुड़ने के 3 आसान चरण"
            className="preview-info-title-input"
            required
          />
        </div>

        {/* Subtitle / Description Textarea */}
        <div>
          <textarea 
            rows={2}
            value={infoData.subtitle || ''} 
            onChange={(e) => setInfoData({ ...infoData, subtitle: e.target.value })} 
            placeholder="उपलब्ध साधनाओं की जानकारी देखें, हमसे संपर्क करें..."
            className="preview-info-desc-textarea"
            required
          />
        </div>

      </div>

      {/* 3 Info Cards Configuration */}
      <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginTop: '25px', marginBottom: '15px', borderBottom: '2px solid #e2e8f0', paddingBottom: '8px' }}>
        Info Cards Configuration (Card 1 → Card 2 → Card 3)
      </h3>
      
      <div className="preview-info-cards-grid">
        {cards.map((card, index) => (
          <div key={index} className="preview-info-card-box">
            
            <div className="preview-info-card-header">
              <span>CARD {index + 1} (STEP 0{index + 1})</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {handleMoveInfoCard && (
                  <>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveInfoCard(index, -1)}
                      title="Move Card Left"
                      style={{
                        background: '#1e293b',
                        color: index === 0 ? '#475569' : '#cbd5e1',
                        border: '1px solid #334155',
                        borderRadius: '4px',
                        padding: '2px 7px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={index === cards.length - 1}
                      onClick={() => handleMoveInfoCard(index, 1)}
                      title="Move Card Right"
                      style={{
                        background: '#1e293b',
                        color: index === cards.length - 1 ? '#475569' : '#cbd5e1',
                        border: '1px solid #334155',
                        borderRadius: '4px',
                        padding: '2px 7px',
                        cursor: index === cards.length - 1 ? 'not-allowed' : 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      →
                    </button>
                  </>
                )}
                <span style={{ fontSize: '16px' }}>{card.icon}</span>
              </div>
            </div>

            <div className="preview-info-field">
              <label>Icon / Emoji</label>
              <input 
                type="text" 
                value={card.icon || ''} 
                onChange={(e) => handleInfoCardChange(index, 'icon', e.target.value)}
                placeholder="📋"
              />
            </div>

            <div className="preview-info-field">
              <label>Step Tag (e.g. Step 0{index + 1} · ...)</label>
              <input 
                type="text" 
                value={card.stepTag || ''} 
                onChange={(e) => handleInfoCardChange(index, 'stepTag', e.target.value)}
                placeholder={`Step 0${index + 1}`}
                required
              />
            </div>

            <div className="preview-info-field">
              <label>Main Card Title</label>
              <input 
                type="text" 
                value={card.title || ''} 
                onChange={(e) => handleInfoCardChange(index, 'title', e.target.value)}
                placeholder="Card title"
                required
              />
            </div>

            <div className="preview-info-field">
              <label>English Subtitle</label>
              <input 
                type="text" 
                value={card.subTitle || ''} 
                onChange={(e) => handleInfoCardChange(index, 'subTitle', e.target.value)}
                placeholder="English subtitle"
              />
            </div>

            <div className="preview-info-field">
              <label>Card Description</label>
              <textarea 
                rows={3}
                value={card.description || ''} 
                onChange={(e) => handleInfoCardChange(index, 'description', e.target.value)}
                placeholder="विवरण लिखें..."
                required
              />
            </div>

            <div className="preview-info-field">
              <label>Button Text / Action Label</label>
              <input 
                type="text" 
                value={card.btnText || ''} 
                onChange={(e) => handleInfoCardChange(index, 'btnText', e.target.value)}
                placeholder="Button label"
              />
            </div>

            {/* Manual Button Link Field (Optional — accepts local routes like /registration, file paths, or URLs) */}
            <div className="preview-info-field">
              <label>Button Link (Manual Path / File / URL — Optional)</label>
              <input 
                type="text" 
                value={card.btnLink || ''} 
                onChange={(e) => handleInfoCardChange(index, 'btnLink', e.target.value)}
                placeholder="/registration ya /my-form.html ya https://..."
              />
              {index === 2 && (
                <small style={{ display: 'block', marginTop: '4px', fontSize: '11px', color: '#94a3b8' }}>
                  Demo form ke liye <code style={{ color: '#a5b4fc' }}>/registration</code> ya apni manual file ka path daal sakte hain (mandatory nahi hai).
                </small>
              )}
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}

export default EditInfo;