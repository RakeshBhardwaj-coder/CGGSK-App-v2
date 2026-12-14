import React, { useState, useEffect } from 'react';
import { db } from '../../firebase.js';
import { doc, getDoc } from 'firebase/firestore';
import './home.css'; // Ensure the correct path to your CSS file

function Home({ hasAd = false, adContent = null }) {
  const [content, setContent] = useState({
    badgeText: 'छत्तीसगढ़ ग्रामीण साधना केंद्र द्वारा संचालित',
    mainTitle: 'प्रामाणिक ग्रामीण साधना मार्गदर्शन',
    highlightText: 'गुरु कृपा से सिद्धि तक',
    description: 'ध्यान, तंत्र-मंत्र और शक्ति साधना की परंपरागत विधियों को सरल, स्पष्ट एवं व्यवस्थित मार्गदर्शन के साथ समझें और सीखें। हमारे सभी साधना पाठ्यक्रमों की शुल्क एवं शक्ति राशि पारदर्शी रूप से निर्धारित है।'
  });

  useEffect(() => {
    const fetchHomeContent = async () => {
      try {
        const docRef = doc(db, 'settings', 'homeContent');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setContent(docSnap.data());
        }
      } catch (error) {
        console.error("Error loading home content from firestore:", error);
      }
    };
    fetchHomeContent();
  }, []);

  const showAd = hasAd && (adContent !== null && adContent !== undefined);

  return (
    <div className="home-container">
      <section id="home" className="section">
        {/* Background Overlay for image readability */}
        <div className="hero-overlay"></div>

        <div className="hero-content">
          {/* Top Tag */}
          <div className="hero-badge">
            {content.badgeText}
          </div>

          {/* Main Headings */}
          <h1 className="hero-title">
            {content.mainTitle}
            <span className="hero-highlight">{content.highlightText}</span>
          </h1>

          {/* Description */}
          <p className="hero-description">
            {content.description}
          </p>

          {/* Social Media Buttons */}
          <div className="social-buttons">
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="social-btn youtube">
              <span className="icon">▶</span> YouTube
            </a>
            <a href="https://whatsapp.com" target="_blank" rel="noopener noreferrer" className="social-btn whatsapp">
              <span className="icon">💬</span> WhatsApp
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="social-btn instagram">
              <span className="icon">📸</span> Instagram
            </a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-btn facebook">
              <span className="icon">f</span> Facebook
            </a>
          </div>

          {/* Divider line */}
          <div className="divider"></div>

          {/* 🌟 HORIZONTAL AD SECTION */}
          {showAd && (
            <div className="dynamic-horizontal-ad-wrapper">
              <div className="horizontal-ad-box">
                {adContent}
              </div>
            </div>
          )}

        </div>
      </section>
    </div>
  );
}

export default Home;