import React, { useState, useEffect } from 'react';
import { db } from '../../firebase.js';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import "./process.css";

function Process({ isAdmin = false }) {
  // Heading aur description ke liye state
  const [headingData, setHeadingData] = useState({
    eyebrow: "✦ हमारी विशेषताएँ ✦",
    title: "विश्वास और मार्गदर्शन",
    highlight: "मार्गदर्शन",
    description: "आपकी आवश्यकताओं के अनुसार व्यक्तिगत मार्गदर्शन, प्रामाणिक पद्धति और पारदर्शी जानकारी।"
  });

  // Process cards ke data ke liye state
  const [processItems, setProcessItems] = useState([
    {
      number: "01",
      icon: "🙏",
      title: "100%",
      description: "व्यक्तिगत मार्गदर्शन",
    },
    {
      number: "02",
      icon: "📞",
      title: "+91 6268460284",
      description: "डायरेक्ट संपर्क नंबर",
    },
    {
      number: "03",
      icon: "🪔",
      title: "तंत्र, मंत्र, साधना",
      description: "प्रामाणिक साधना पद्धति",
    },
    {
      number: "04",
      icon: "✨",
      title: "पारदर्शी",
      description: "स्पष्ट शक्ति राशि",
    },
  ]);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  // Firestore se data fetch karna (jaise Home component me kiya hai)
  useEffect(() => {
    const fetchProcessContent = async () => {
      try {
        const docRef = doc(db, 'settings', 'processContent');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.heading) setHeadingData(data.heading);
          if (data.items) setProcessItems(data.items);
        }
      } catch (error) {
        console.error("Error loading process content from firestore:", error);
      }
    };
    fetchProcessContent();
  }, []);

  // Changes ko Firestore me save karne ka function
  const handleSaveChanges = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'settings', 'processContent');
      await setDoc(docRef, {
        heading: headingData,
        items: processItems
      });
      setIsEditing(false);
      alert('परिवर्तन सफलतापूर्वक सहेज लिए गए हैं!');
    } catch (error) {
      console.error("Error saving process content:", error);
      alert('सेव करते समय त्रुटि आई है।');
    } finally {
      setLoading(false);
    }
  };

  const handleHeadingChange = (e) => {
    const { name, value } = e.target;
    setHeadingData(prev => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...processItems];
    updatedItems[index][field] = value;
    setProcessItems(updatedItems);
  };

  return (
    <section id="process" className="process-section">
      <div className="process-container">

        {/* Agar admin ho toh Edit/Save ka control dikhega */}
        {isAdmin && (
          <div style={{ textAlign: 'right', marginBottom: '20px' }}>
            {isEditing ? (
              <div style={{ display: 'inline-flex', gap: '10px' }}>
                <button 
                  onClick={handleSaveChanges}
                  disabled={loading}
                  style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                  type="button"
                >
                  {loading ? 'सहेजा जा रहा है...' : 'बदलाव सहेजें (Save)'}
                </button>
                <button 
                  onClick={() => setIsEditing(false)}
                  style={{ padding: '8px 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                  type="button"
                >
                  रद्द करें (Cancel)
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsEditing(true)}
                style={{ padding: '8px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                type="button"
              >
                सेक्शन एडिट करें (Edit Section)
              </button>
            )}
          </div>
        )}

        <div className="process-heading">
          {isEditing ? (
            <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#f8fafc', padding: '15px', borderRadius: '8px' }}>
              <input 
                type="text" 
                name="eyebrow" 
                value={headingData.eyebrow} 
                onChange={handleHeadingChange}
                style={{ padding: '8px', fontSize: '14px', width: '100%' }}
                placeholder="Eyebrow Text"
              />
              <input 
                type="text" 
                name="title" 
                value={headingData.title} 
                onChange={handleHeadingChange}
                style={{ padding: '8px', fontSize: '16px', width: '100%' }}
                placeholder="Main Title"
              />
              <textarea 
                name="description" 
                value={headingData.description} 
                onChange={handleHeadingChange}
                style={{ padding: '8px', fontSize: '14px', width: '100%', minHeight: '60px' }}
                placeholder="Description"
              />
            </div>
          ) : (
            <>
              <span className="process-eyebrow">
                {headingData.eyebrow}
              </span>

              <h2>
                {headingData.title.split(' ')[0]} <span>{headingData.highlight}</span>
              </h2>

              <p>{headingData.description}</p>
            </>
          )}
        </div>

        <div className="process-grid">
          {processItems.map((item, index) => (
            <article className="process-card" key={item.number}>
              <span className="process-number">
                {item.number}
              </span>

              {isEditing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '15px 0', background: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                  <input 
                    type="text" 
                    value={item.icon} 
                    onChange={(e) => handleItemChange(index, 'icon', e.target.value)}
                    placeholder="Icon / Emoji"
                    style={{ padding: '6px', fontSize: '14px' }}
                  />
                  <input 
                    type="text" 
                    value={item.title} 
                    onChange={(e) => handleItemChange(index, 'title', e.target.value)}
                    placeholder="Title / Number"
                    style={{ padding: '6px', fontSize: '14px' }}
                  />
                  <input 
                    type="text" 
                    value={item.description} 
                    onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                    placeholder="Description"
                    style={{ padding: '6px', fontSize: '14px' }}
                  />
                </div>
              ) : (
                <>
                  <div className="process-icon">
                    {item.icon}
                  </div>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>
                </>
              )}

              <div className="process-card-line" />
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}

export default Process;