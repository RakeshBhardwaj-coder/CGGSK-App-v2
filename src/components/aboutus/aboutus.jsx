import React, { useState, useEffect } from 'react';
import { db } from '../../firebase.js'; // Apne Firebase config file path ke mutabiq check kar lein
import { doc, getDoc } from 'firebase/firestore';
import "./aboutus.css";

const AboutUs = () => {
  const [aboutData, setAboutData] = useState({
    youtubeTitle: 'हमारे आधिकारिक यूट्यूब चैनल से जुड़ें',
    youtubeDesc: 'साधना की गुप्त जानकारी, मंत्र उच्चारण और लाइव सत्संग के लिए अभी सब्सक्राइब करें।',
    youtubeLink: 'https://www.youtube.com/@cg-gramin-shadhna-kendra',
    youtubeHandle: '@cg-gramin-shadhna-kendra',
    missionTag: 'छत्तीसगढ़ ग्रामीण साधना केंद्र',
    missionTitle: 'हमारा उद्देश्य',
    missionDesc1: 'छत्तीसगढ़ ग्रामीण साधना केंद्र का मुख्य लक्ष्य ग्रामीण एवं प्राचीन शास्त्रों व वैदिक साधनाओं को बिना किसी अंधविश्वास के, सही व प्रमाणिक विधि से साधकों तक पहुँचाना है।',
    missionDesc2: 'यदि आप किसी भी साधना के बारे में मार्गदर्शन पाना चाहते हैं या गुरुजी से बात करना चाहते हैं, तो सीधे फोन नंबर',
    phone: '+91 6268460284',
    contactTitle: 'सीधे गुरुजी से संपर्क करें',
    contactDesc: 'यदि आपको सही साधना चुनने में मार्गदर्शन चाहिए या कोई प्रश्न है, तो तुरंत फोन या व्हाट्सएप करें।'
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAboutContent = async () => {
      try {
        const docRef = doc(db, 'settings', 'aboutContent');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setAboutData((prev) => ({
            ...prev,
            ...data
          }));
        }
      } catch (error) {
        console.error("Error fetching about content:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAboutContent();
  }, []);

  const rawPhone = aboutData.phone || '+91 6268460284';
  const cleanPhone = rawPhone.replace(/\s+/g, '');

  return (
    <section className="aboutus-section" id="aboutus">
      {/* YouTube Banner */}
      <div className="aboutus-youtube">
        <div className="aboutus-youtube-inner">
          <div className="aboutus-youtube-info">
            <div className="aboutus-youtube-icon">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
            </div>

            <div>
              <h3>{aboutData.youtubeTitle}</h3>
              <p>{aboutData.youtubeDesc}</p>
            </div>
          </div>

          <a
            className="aboutus-youtube-button"
            href={aboutData.youtubeLink || "https://www.youtube.com/@cg-gramin-shadhna-kendra"}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>▶</span> {aboutData.youtubeHandle || '@cg-gramin-shadhna-kendra'}
          </a>
        </div>
      </div>

      {/* About / Mission */}
      <div className="aboutus-mission">
        <div className="aboutus-mission-card">
          <div className="aboutus-om"><img src="/logo.png" alt="ॐ" /></div>

          <div className="aboutus-mission-content">
            <span className="aboutus-tag">
              {aboutData.missionTag}
            </span>

            <h2>{aboutData.missionTitle}</h2>

            <p>{aboutData.missionDesc1}</p>

            <p>
              {aboutData.missionDesc2}{" "}
              <a href={`tel:${cleanPhone}`}>
                {rawPhone}
              </a>{" "}
              पर संपर्क कर सकते हैं।
            </p>
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="aboutus-contact-section">
        <h2>{aboutData.contactTitle}</h2>

        <p>{aboutData.contactDesc}</p>

        <div className="aboutus-contact-buttons">
          <a
            href={`tel:${cleanPhone}`}
            className="aboutus-call-button"
          >
            <span>♧</span>
            कॉल करें: {rawPhone}
          </a>

          <a
            href={`https://wa.me/${cleanPhone.replace('+', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="aboutus-whatsapp-button"
          >
            <span>◉</span>
            व्हाट्सएप पर मैसेज करें
          </a>
        </div>
      </div>
    </section>
  );
};

export default AboutUs;