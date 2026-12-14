import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase.js';
import { doc, getDoc, setDoc } from 'firebase/firestore';

function EditPages() {
  const [badgeText, setBadgeText] = useState('छत्तीसगढ़ ग्रामीण साधना केंद्र द्वारा संचालित');
  const [mainTitle, setMainTitle] = useState('प्रामाणिक ग्रामीण साधना मार्गदर्शन');
  const [highlightText, setHighlightText] = useState('गुरु कृपा से सिद्धि तक');
  const [description, setDescription] = useState(
    'ध्यान, तंत्र-मंत्र और शक्ति साधना की परंपरागत विधियों को सरल, स्पष्ट एवं व्यवस्थित मार्गदर्शन के साथ समझें और सीखें। हमारे सभी साधना पाठ्यक्रमों की शुल्क एवं शक्ति राशि पारदर्शी रूप से निर्धारित है।'
  );
  
  // Social Links State
  const [youtubeLink, setYoutubeLink] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const [instagramLink, setInstagramLink] = useState('');
  const [facebookLink, setFacebookLink] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Firebase se purana data load karna
  useEffect(() => {
    const fetchHomeContent = async () => {
      try {
        setLoading(true);
        const docRef = doc(db, 'settings', 'homeContent');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.badgeText) setBadgeText(data.badgeText);
          if (data.mainTitle) setMainTitle(data.mainTitle);
          if (data.highlightText) setHighlightText(data.highlightText);
          if (data.description) setDescription(data.description);
          if (data.youtubeLink) setYoutubeLink(data.youtubeLink);
          if (data.whatsappLink) setWhatsappLink(data.whatsappLink);
          if (data.instagramLink) setInstagramLink(data.instagramLink);
          if (data.facebookLink) setFacebookLink(data.facebookLink);
        }
      } catch (error) {
        console.error("Error fetching home content:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeContent();
  }, []);

  // Firebase mein data save/update karna
  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const docRef = doc(db, 'settings', 'homeContent');
      await setDoc(docRef, {
        badgeText,
        mainTitle,
        highlightText,
        description,
        youtubeLink,
        whatsappLink,
        instagramLink,
        facebookLink,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert("Home page content successfully update ho gaya hai!");
    } catch (error) {
      console.error("Error saving content:", error);
      alert("Save karne mein error aayi hai.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Loading content...</div>;
  }

  return (
    <div style={{ padding: '20px', maxWidth: '800px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      <h2 style={{ marginBottom: '20px', color: '#1e293b' }}>Edit Home Page Content</h2>
      
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Top Badge Text:</label>
          <input 
            type="text" 
            value={badgeText} 
            onChange={(e) => setBadgeText(e.target.value)} 
            placeholder="जैसे: छत्तीसगढ़ ग्रामीण साधना केंद्र द्वारा संचालित"
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Main Title Heading:</label>
          <input 
            type="text" 
            value={mainTitle} 
            onChange={(e) => setMainTitle(e.target.value)} 
            placeholder="जैसे: प्रामाणिक ग्रामीण साधना मार्गदर्शन"
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Highlight Text (Blue Sub-heading):</label>
          <input 
            type="text" 
            value={highlightText} 
            onChange={(e) => setHighlightText(e.target.value)} 
            placeholder="जैसे: गुरु कृपा से सिद्धि तक"
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Description Paragraph:</label>
          <textarea 
            rows="4" 
            value={description} 
            onChange={(e) => setDescription(e.target.value)} 
            placeholder="होम पेज का विवरण लिखें..."
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontFamily: 'inherit' }}
            required
          />
        </div>

        <hr style={{ margin: '15px 0', border: '0', borderTop: '1px solid #e2e8f0' }} />
        <h3 style={{ fontSize: '16px', color: '#1e293b' }}>Social Media Links</h3>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>YouTube Link:</label>
          <input 
            type="url" 
            value={youtubeLink} 
            onChange={(e) => setYoutubeLink(e.target.value)} 
            placeholder="https://youtube.com/..."
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>WhatsApp Link:</label>
          <input 
            type="url" 
            value={whatsappLink} 
            onChange={(e) => setWhatsappLink(e.target.value)} 
            placeholder="https://whatsapp.com/..."
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Instagram Link:</label>
          <input 
            type="url" 
            value={instagramLink} 
            onChange={(e) => setInstagramLink(e.target.value)} 
            placeholder="https://instagram.com/..."
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Facebook Link:</label>
          <input 
            type="url" 
            value={facebookLink} 
            onChange={(e) => setFacebookLink(e.target.value)} 
            placeholder="https://facebook.com/..."
            style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
          />
        </div>

        <button 
          type="submit" 
          disabled={saving}
          style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '12px 20px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px', alignSelf: 'flex-start', marginTop: '10px' }}
        >
          {saving ? 'Saving Changes...' : 'Save Home Changes'}
        </button>
      </form>
    </div>
  );
}

export default EditPages;