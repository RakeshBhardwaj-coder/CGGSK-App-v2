import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase.js';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// Sub-components import karein
import EditHome from './editHome.jsx';
import EditProcess from './editProcess.jsx';
import EditInfo from './editInfo.jsx';
import EditAboutUs from './editAboutUs.jsx';
import EditFooter from './editFooter.jsx'; // 👈 Footer component imported
import { normalizeInfoCards } from '../../info/info.jsx';

function EditableDashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Home state
  const [homeData, setHomeData] = useState({
    badgeText: '',
    mainTitle: '',
    highlightText: '',
    description: '',
    youtubeLink: '',
    whatsappLink: '',
    instagramLink: '',
    facebookLink: ''
  });

  // Process state
  const [processData, setProcessData] = useState({
    eyebrow: '',
    title: '',
    highlight: '',
    description: '',
    items: [
      { number: '01', icon: '', title: '', description: '' },
      { number: '02', icon: '', title: '', description: '' },
      { number: '03', icon: '', title: '', description: '' },
      { number: '04', icon: '', title: '', description: '' }
    ]
  });

  // Info state (Heading & 3 Cards)
  const [infoData, setInfoData] = useState({
    badgeText: 'आसान प्रक्रिया • Easy information',
    title: 'साधना से जुड़ने के 3 आसान चरण',
    subtitle: 'उपलब्ध साधनाओं की जानकारी देखें, हमसे संपर्क करें और आवश्यक फॉर्म पूरा करके अपनी प्रक्रिया शुरू करें।',
    cards: [
      { step: '01', icon: '📋', stepTag: 'Step 01 · पहले देखें', title: 'उपलब्ध साधनाएँ', subTitle: 'Listed Sadhna & Details', description: '', btnText: 'साधनाएँ देखें · View Sadhna', btnLink: '#sadhna' },
      { step: '02', icon: '🎧', stepTag: 'Step 02 · संपर्क करें', title: 'संपर्क विवरण', subTitle: 'Contact Details', description: '', btnText: 'Chat on WhatsApp', btnLink: 'https://wa.me/916268460284' },
      { step: '03', icon: '📄', stepTag: 'Step 03 · फॉर्म पूरा करें', title: 'पंजीकरण / संपर्क फॉर्म', subTitle: 'Registration & Contact Form', description: '', btnText: 'पंजीकरण फॉर्म खोलें • Open Form', btnLink: '/registration' }
    ]
  });

  // About Us state
  const [aboutData, setAboutData] = useState({
    youtubeTitle: '',
    youtubeSub: '',
    youtubeHandle: '',
    badgeText: '',
    mainHeading: '',
    objectiveDesc: '',
    contactHeading: '',
    contactSubtext: '',
    phone: ''
  });

  // Footer state 👈 Naya Footer State
  const [footerData, setFooterData] = useState({
    title: '',
    tagline: '',
    youtubeHandle: '',
    phone: '',
    whatsapp: '',
    timing: '',
    address: '',
    copyright: '',
    disclaimerNote: ''
  });

  useEffect(() => {
    const fetchPageData = async () => {
      try {
        setLoading(true);
        const docRef = doc(db, 'settings', `${activeTab}Content`);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (activeTab === 'home') {
            setHomeData({ 
              badgeText: data.badgeText || '', 
              mainTitle: data.mainTitle || '', 
              highlightText: data.highlightText || '', 
              description: data.description || '',
              youtubeLink: data.youtubeLink || '',
              whatsappLink: data.whatsappLink || '',
              instagramLink: data.instagramLink || '',
              facebookLink: data.facebookLink || ''
            });
          }
          if (activeTab === 'process') {
            setProcessData({
              eyebrow: data.heading?.eyebrow || data.eyebrow || '',
              title: data.heading?.title || data.title || '',
              highlight: data.heading?.highlight || data.highlight || '',
              description: data.heading?.description || data.description || '',
              items: data.items || processData.items
            });
          }
          if (activeTab === 'info') {
            setInfoData({
              badgeText: data.badgeText || '',
              title: data.title || '',
              subtitle: data.subtitle || '',
              cards: data.cards && data.cards.length > 0 ? normalizeInfoCards(data.cards) : infoData.cards
            });
          }
          if (activeTab === 'about') {
            setAboutData({
              youtubeTitle: data.youtubeTitle || '',
              youtubeSub: data.youtubeSub || '',
              youtubeHandle: data.youtubeHandle || '',
              badgeText: data.badgeText || '',
              mainHeading: data.mainHeading || '',
              objectiveDesc: data.objectiveDesc || '',
              contactHeading: data.contactHeading || '',
              contactSubtext: data.contactSubtext || '',
              phone: data.phone || ''
            });
          }
          if (activeTab === 'footer') {
            setFooterData({
              title: data.title || '',
              tagline: data.tagline || '',
              youtubeHandle: data.youtubeHandle || '',
              phone: data.phone || '',
              whatsapp: data.whatsapp || '',
              timing: data.timing || '',
              address: data.address || '',
              copyright: data.copyright || '',
              disclaimerNote: data.disclaimerNote || ''
            });
          }
        }
      } catch (error) {
        console.error("Error fetching content:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPageData();
  }, [activeTab]);

  const handleProcessItemChange = (index, field, value) => {
    const updatedItems = [...processData.items];
    updatedItems[index][field] = value;
    setProcessData({ ...processData, items: updatedItems });
  };

  const handleInfoCardChange = (index, field, value) => {
    const updatedCards = [...infoData.cards];
    updatedCards[index] = { ...updatedCards[index], [field]: value };
    setInfoData({ ...infoData, cards: updatedCards });
  };

  const handleMoveInfoCard = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= infoData.cards.length) return;
    const updatedCards = [...infoData.cards];
    const temp = updatedCards[index];
    updatedCards[index] = updatedCards[targetIndex];
    updatedCards[targetIndex] = temp;
    const renumbered = updatedCards.map((card, idx) => ({
      ...card,
      step: `0${idx + 1}`,
    }));
    setInfoData({ ...infoData, cards: renumbered });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const docRef = doc(db, 'settings', `${activeTab}Content`);
      
      let payload = {};
      if (activeTab === 'home') payload = homeData;
      else if (activeTab === 'process') {
        payload = {
          heading: {
            eyebrow: processData.eyebrow,
            title: processData.title,
            highlight: processData.highlight,
            description: processData.description
          },
          items: processData.items
        };
      }
      else if (activeTab === 'info') {
        payload = infoData;
      }
      else if (activeTab === 'about') {
        payload = aboutData;
      }
      else if (activeTab === 'footer') {
        payload = footerData; // 👈 Footer payload mapping
      }

      await setDoc(docRef, { ...payload, updatedAt: new Date().toISOString() }, { merge: true });
      alert(`${activeTab.toUpperCase()} page content successfully update ho gaya hai!`);
    } catch (error) {
      console.error("Error saving:", error);
      alert("Save karne mein error aayi hai.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
      <h2 style={{ marginBottom: '15px', color: '#1e293b' }}>Website Pages Editor</h2>
      <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '20px' }}>Yahan se aap website ke alag-alag sections aur social links ko live edit kar sakte hain.</p>

      {/* Navigation Tabs (Added 'footer') */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {['home', 'process', 'info', 'about', 'footer'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 18px',
              borderRadius: '6px',
              border: 'none',
              fontWeight: 'bold',
              cursor: 'pointer',
              textTransform: 'capitalize',
              backgroundColor: activeTab === tab ? '#4f46e5' : '#f1f5f9',
              color: activeTab === tab ? '#fff' : '#475569',
              transition: 'all 0.2s ease'
            }}
            type="button"
          >
            {tab === 'about' ? 'About Us' : tab === 'footer' ? 'Footer' : tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#4f46e5', fontWeight: 'bold' }}>Loading content...</div>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          {/* Active Tab render */}
          {activeTab === 'home' && (
            <EditHome homeData={homeData} setHomeData={setHomeData} />
          )}

          {activeTab === 'process' && (
            <EditProcess 
              processData={processData} 
              setProcessData={setProcessData} 
              handleProcessItemChange={handleProcessItemChange} 
            />
          )}

          {activeTab === 'info' && (
            <EditInfo 
              infoData={infoData} 
              setInfoData={setInfoData} 
              handleInfoCardChange={handleInfoCardChange}
              handleMoveInfoCard={handleMoveInfoCard}
            />
          )}

          {activeTab === 'about' && (
            <EditAboutUs 
              aboutData={aboutData} 
              setAboutData={setAboutData} 
            />
          )}

          {activeTab === 'footer' && (
            <EditFooter 
              aboutData={footerData} 
              setAboutData={setFooterData} 
            />
          )}

          {/* Centered Save Button */}
          <div className="edit-save-container" style={{ display: 'flex', justifyContent: 'center', marginTop: '30px' }}>
            <button 
              type="submit" 
              disabled={saving}
              className="edit-save-btn"
              style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '12px 32px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px' }}
            >
              {saving ? 'Saving Changes...' : `Save ${activeTab.toUpperCase()} Changes`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default EditableDashboard;