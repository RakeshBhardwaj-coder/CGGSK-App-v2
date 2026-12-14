import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../../firebase.js';
import { doc, getDoc } from 'firebase/firestore';
import "./info.css";

const DEFAULT_INFO_CARDS = [
  {
    step: '01',
    icon: '📋',
    stepTag: 'Step 01 · पहले देखें',
    title: 'उपलब्ध साधनाएँ',
    subTitle: 'Listed Sadhna & Details',
    description: 'उपलब्ध साधनाओं की पूरी जानकारी देखें। Price, Duration, Benefits, Disclaimer और Guru Diksha से संबंधित आवश्यक जानकारी ध्यानपूर्वक पढ़ें।',
    btnText: 'साधनाएँ देखें · View Sadhna',
    btnLink: '#sadhna'
  },
  {
    step: '02',
    icon: '🎧',
    stepTag: 'Step 02 · संपर्क करें',
    title: 'संपर्क विवरण',
    subTitle: 'Contact Details',
    description: 'साधना से संबंधित किसी भी जानकारी के लिए सीधे हमसे संपर्क करें। Call या WhatsApp के माध्यम से अपनी query पूछ सकते हैं।',
    btnText: 'Chat on WhatsApp',
    btnLink: 'https://wa.me/916268460284'
  },
  {
    step: '03',
    icon: '📄',
    stepTag: 'Step 03 · फॉर्म पूरा करें',
    title: 'पंजीकरण / संपर्क फॉर्म',
    subTitle: 'Registration & Contact Form',
    description: 'फॉर्म में पूछी गई सभी आवश्यक जानकारी (जैसे नाम, संपर्क विवरण और अन्य विवरण) हिंदी या अंग्रेजी में सही-सही भरें।',
    btnText: 'पंजीकरण फॉर्म खोलें • Open Form',
    btnLink: '/registration'
  }
];

function isFormCard(card) {
  const text = `${card?.title || ''} ${card?.subTitle || ''} ${card?.stepTag || ''} ${card?.btnText || ''} ${card?.btnLink || ''}`.toLowerCase();
  return (
    text.includes('google form') ||
    text.includes('fill form') ||
    text.includes('contact form') ||
    text.includes('registration') ||
    text.includes('फॉर्म') ||
    text.includes('पंजीकरण') ||
    text.includes('forms.gle') ||
    text.includes('docs.google.com')
  );
}

function isContactCard(card) {
  const text = `${card?.title || ''} ${card?.subTitle || ''} ${card?.stepTag || ''} ${card?.btnText || ''} ${card?.btnLink || ''}`.toLowerCase();
  if (isFormCard(card) && !text.includes('whatsapp') && !text.includes('wa.me') && !text.includes('contact details') && !text.includes('संपर्क विवरण')) {
    return false;
  }
  return (
    text.includes('संपर्क विवरण') ||
    text.includes('contact details') ||
    text.includes('contact') ||
    text.includes('संपर्क') ||
    text.includes('whatsapp') ||
    text.includes('wa.me') ||
    text.includes('tel:')
  );
}

function resolveCardBtnLink(card, isFormSlot = false) {
  const rawLink = (card?.btnLink || '').trim();
  const lowerLink = rawLink.toLowerCase();
  const btnText = (card?.btnText || '').toLowerCase();

  const isGoogleOrEmptyFormLink =
    btnText.includes('google form') ||
    btnText.includes('fill google') ||
    lowerLink.includes('forms.gle') ||
    lowerLink.includes('docs.google.com') ||
    lowerLink.includes('google.com/forms');

  if (isGoogleOrEmptyFormLink) {
    return '/registration';
  }

  if (isFormSlot && (!rawLink || rawLink === '#' || lowerLink === 'registration' || lowerLink === './registration')) {
    return '/registration';
  }

  if (lowerLink === 'registration' || lowerLink === './registration') {
    return '/registration';
  }

  return rawLink;
}

export function normalizeInfoCards(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return DEFAULT_INFO_CARDS;

  // Classify raw cards BEFORE merging DEFAULT_INFO_CARDS so fallback subTitles don't confuse detection
  const raw1 = cards[1];
  const raw2 = cards[2];
  const needsSwap = cards.length >= 3 && isFormCard(raw1) && isContactCard(raw2) && !isContactCard(raw1);

  const orderedRaw = needsSwap
    ? [cards[0], raw2, raw1, ...cards.slice(3)]
    : cards;

  return orderedRaw.map((c, idx) => {
    const merged = {
      ...DEFAULT_INFO_CARDS[idx],
      ...(c || {}),
      // Preserve explicit blank fields if admin intentionally cleared them, except fallback step
      step: c?.step || `0${idx + 1}`,
    };

    if (needsSwap && idx === 1) {
      merged.step = '02';
      merged.stepTag = c?.stepTag ? c.stepTag.replace(/03/g, '02') : 'Step 02 · संपर्क करें';
    }
    if (needsSwap && idx === 2) {
      merged.step = '03';
      merged.stepTag = c?.stepTag ? c.stepTag.replace(/02/g, '03') : 'Step 03 · फॉर्म पूरा करें';
    }

    const isFormSlot = idx === 2 || isFormCard(c);
    merged.btnLink = resolveCardBtnLink(merged, isFormSlot);
    return merged;
  });
}

function CardActionLink({ href, className, children }) {
  const target = (href || '').trim();

  if (target.startsWith('#') && target.length > 1) {
    const handleHashClick = (e) => {
      const el = document.getElementById(target.slice(1));
      if (el) {
        e.preventDefault();
        const nav = document.querySelector('.navbar');
        const navHeight = nav ? nav.offsetHeight : 80;
        const top = el.getBoundingClientRect().top + window.scrollY - navHeight;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    };
    return (
      <a className={className} href={target} onClick={handleHashClick}>
        {children}
      </a>
    );
  }

  if (target.startsWith('/') && !target.endsWith('.pdf') && !target.endsWith('.html')) {
    return (
      <Link className={className} to={target}>
        {children}
      </Link>
    );
  }

  const isExternal = target.startsWith('http://') || target.startsWith('https://');
  return (
    <a
      className={className}
      href={target || '#'}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      download={target.endsWith('.pdf') ? true : undefined}
    >
      {children}
    </a>
  );
}

const Information = () => {
  const [infoData, setInfoData] = useState({
    badgeText: 'आसान प्रक्रिया • Easy information',
    title: 'साधना से जुड़ने के 3 आसान चरण',
    subtitle: 'उपलब्ध साधनाओं की जानकारी देखें, हमसे संपर्क करें और आवश्यक फॉर्म पूरा करके अपनी प्रक्रिया शुरू करें।',
    cards: DEFAULT_INFO_CARDS,
  });

  useEffect(() => {
    const fetchInfoContent = async () => {
      try {
        const docRef = doc(db, 'settings', 'infoContent');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setInfoData((prev) => ({
            ...prev,
            badgeText: data.badgeText || prev.badgeText,
            title: data.title || prev.title,
            subtitle: data.subtitle || data.content || prev.subtitle,
            cards: data.cards && data.cards.length > 0 ? normalizeInfoCards(data.cards) : prev.cards,
          }));
        }
      } catch (error) {
        console.error("Error loading info content from firestore:", error);
      }
    };

    fetchInfoContent();
  }, []);

  const card1 = infoData.cards[0] || DEFAULT_INFO_CARDS[0];
  const card2 = infoData.cards[1] || DEFAULT_INFO_CARDS[1];
  const card3 = infoData.cards[2] || DEFAULT_INFO_CARDS[2];

  return (
    <section className="information-section" id="information">
      <div className="information-container">
        
        {/* Dynamic Header Section */}
        <div className="information-heading">
          <span className="information-badge">
            {infoData.badgeText}
          </span>

          <h2>{infoData.title}</h2>

          <p>{infoData.subtitle}</p>
        </div>

        <div className="information-grid">
          
          {/* Card 1: Step 01 - Available Sadhna / Resources */}
          <article className="information-card information-blue">
            <div className="information-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <span className="information-step">
              {card1.stepTag || `Step 01 · ${card1.title || 'पहले देखें'}`}
            </span>

            <h3>{card1.title || 'उपलब्ध साधनाएँ'}</h3>

            <h4>{card1.subTitle || 'Listed Sadhna & Details'}</h4>

            <p className="information-description">
              {card1.description}
            </p>

            {card1.disclaimerText && (
              <a 
                className="information-disclaimer" 
                href={card1.disclaimerLink || "./impfiles/disclaimer.html"} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <span className="info-symbol">ⓘ</span>
                {card1.disclaimerText}
              </a>
            )}

            <CardActionLink className="information-button" href={card1.btnLink || "#sadhna"}>
              <span>◎</span>
              {card1.btnText || 'साधनाएँ देखें · View Sadhna'}
            </CardActionLink>
          </article>

          {/* Card 2: Step 02 - Contact Details */}
          <article className="information-card information-green">
            <div className="information-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 13v-2a8 8 0 0 1 16 0v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <rect x="3" y="12" width="4" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
                <rect x="17" y="12" width="4" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
                <path d="M17 19a5 5 0 0 1-5 3h-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>

            <span className="information-step">
              {card2.stepTag || `Step 02 · ${card2.title || 'संपर्क करें'}`}
            </span>

            <h3>{card2.title || 'संपर्क विवरण'}</h3>

            <h4>{card2.subTitle || 'Contact Details'}</h4>

            <p className="information-description">
              {card2.description}
            </p>

            <div className="information-contact-list">
              <CardActionLink
                className="information-contact"
                href={card2.btnLink || card2.whatsappLink || "https://wa.me/916268460284"}
              >
                <span className="contact-icon">◉</span>
                <span className="contact-text">
                  <small>WhatsApp / Contact</small>
                  <strong>{card2.btnText || 'Chat on WhatsApp'}</strong>
                </span>
              </CardActionLink>
            </div>
          </article>

          {/* Card 3: Step 03 - Contact / Registration Form */}
          <article className="information-card information-cyan">
            <div className="information-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13 3v5h5M15 16l4-4 2 2-4 4-3 1 1-3Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <span className="information-step">
              {card3.stepTag || `Step 03 · ${card3.title || 'फॉर्म पूरा करें'}`}
            </span>

            <h3>{card3.title || 'पंजीकरण / संपर्क फॉर्म'}</h3>

            <h4>{card3.subTitle || 'Registration & Contact Form'}</h4>

            <p className="information-description">
              {card3.description}
            </p>

            {card3.noticeText && (
              <div className="information-notice">
                <span>ⓘ</span>
                <p>{card3.noticeText}</p>
              </div>
            )}

            <CardActionLink
              className="information-button"
              href={card3.btnLink || "/registration"}
            >
              <span>♧</span>
              {card3.btnText || 'पंजीकरण फॉर्म खोलें • Open Form'}
            </CardActionLink>
          </article>

        </div>
      </div>
    </section>
  );
};

export default Information;