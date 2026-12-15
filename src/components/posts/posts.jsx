import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { collection, onSnapshot, addDoc, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../../firebase.js';
import './posts.css';

const stripHtml = (html) => {
  if (!html) return '';
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

const formatPriceLabel = (price, priceNote) => {
  const raw = String(price ?? '').trim();
  if (!raw) return null;
  const isZero = raw === '0' || raw.toLowerCase() === 'free' || raw === 'निःशुल्क';
  const main = isZero ? 'निःशुल्क (Free)' : raw.startsWith('₹') ? raw : `₹${raw}`;
  return priceNote ? `${main} • ${priceNote}` : main;
};

function Posts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);

  // Free Email Updates Subscription state
  const [subEmail, setSubEmail] = useState('');
  const [subStatus, setSubStatus] = useState('');
  const [subSaving, setSubSaving] = useState(false);

  const touchStartX = useRef(0);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'posts'),
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => (p.status || 'published') === 'published')
          .sort((a, b) => {
            const ta = new Date(a.createdAt || a.updatedAt || 0).getTime();
            const tb = new Date(b.createdAt || b.updatedAt || 0).getTime();
            return tb - ta;
          });
        setPosts(list);
        setActiveIndex((prev) => (list.length > 0 ? prev % list.length : 0));
        setLoading(false);
      },
      (err) => {
        console.warn('Error loading posts:', err?.message);
        setLoading(false);
      }
    );

    if (auth.currentUser?.email) {
      setSubEmail(auth.currentUser.email);
    }

    return () => unsubscribe();
  }, []);

  // Auto-slide when there are 2 or more posts
  useEffect(() => {
    if (posts.length <= 1 || isPaused || selectedPost) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % posts.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [posts.length, isPaused, selectedPost]);

  const handlePrev = () => {
    if (posts.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + posts.length) % posts.length);
  };

  const handleNext = () => {
    if (posts.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % posts.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (posts.length <= 1) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 45) handleNext();
    else if (diff < -45) handlePrev();
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const cleaned = subEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setSubStatus('कृपया सही ईमेल पता दर्ज करें।');
      return;
    }

    try {
      setSubSaving(true);
      setSubStatus('');
      const existing = await getDocs(
        query(collection(db, 'postSubscribers'), where('email', '==', cleaned))
      );
      if (!existing.empty) {
        setSubStatus('आपका ईमेल पहले से अपडेट लिस्ट में जुड़ा है। धन्यवाद!');
        return;
      }
      await addDoc(collection(db, 'postSubscribers'), {
        email: cleaned,
        name: auth.currentUser?.displayName || cleaned.split('@')[0],
        createdAt: new Date().toISOString(),
      });
      setSubStatus('सफल! अब नए अपडेट की जानकारी आपके ईमेल पर भेजी जाएगी।');
    } catch (err) {
      console.warn('Subscribe error:', err?.message);
      setSubStatus('अभी सेव नहीं हो सका, कृपया लॉगिन करके पुनः प्रयास करें।');
    } finally {
      setSubSaving(false);
    }
  };

  return (
    <section id="posts" className="posts-section">
      <div className="posts-container">
        <div className="posts-header">
          <div className="posts-header-text">
            <span className="posts-badge">
              <i className="fa-solid fa-bullhorn"></i> नवीन सूचनाएँ एवं पोस्ट (Latest Posts & Updates)
            </span>
            <h2>नए अपडेट एवं विशेष सामग्री</h2>
            <p>
              छत्तीसगढ़ ग्रामीण साधना केंद्र की नवीनतम घोषणाएँ, विशेष साधना सामग्री, शुल्क विवरण एवं महत्वपूर्ण सूचनाएँ।
            </p>
          </div>

          {posts.length > 1 && (
            <div className="posts-controls" aria-label="Slider Controls">
              <button
                type="button"
                className="posts-nav-btn"
                onClick={handlePrev}
                aria-label="Previous post"
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
              <span className="posts-counter">
                {activeIndex + 1} / {posts.length}
              </span>
              <button
                type="button"
                className="posts-nav-btn"
                onClick={handleNext}
                aria-label="Next post"
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="posts-empty-card">
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '24px', color: '#4f46e5' }}></i>
            <p>नवीन पोस्ट लोड हो रहे हैं...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="posts-empty-card">
            <div className="posts-empty-icon">📢</div>
            <h3>नवीनतम अपडेट शीघ्र आ रहे हैं</h3>
            <p>
              जब भी कोई नई साधना, सामग्री या महत्वपूर्ण सूचना जोड़ी जाएगी, वह यहाँ स्लाइडिंग कार्ड में दिखाई देगी।
            </p>
          </div>
        ) : (
          <div
            className="posts-slider-viewport"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="posts-slider-track"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {posts.map((post) => {
                const priceLabel = formatPriceLabel(post.price, post.priceNote);
                const sanitizedHtml = DOMPurify.sanitize(post.contentHtml || '');
                const plainText = stripHtml(sanitizedHtml);
                const ctaTarget = (post.ctaLink || '').trim();
                const isInternal = ctaTarget.startsWith('/');

                return (
                  <div className="posts-slide" key={post.id}>
                    <article className={`posts-card ${post.imageUrl ? 'posts-card--with-media' : ''}`}>
                      {post.imageUrl && (
                        <div className="posts-media">
                          <img src={post.imageUrl} alt={post.title || 'Post Update'} loading="lazy" />
                        </div>
                      )}

                      <div className="posts-body">
                        <div className="posts-meta-row">
                          <span className="posts-tag">
                            {post.badge || 'नया अपडेट • Update'}
                          </span>
                          {priceLabel && (
                            <span className="posts-price-tag">
                              <i className="fa-solid fa-tag"></i> {priceLabel}
                            </span>
                          )}
                          <span className="posts-date">
                            {post.createdAt
                              ? new Date(post.createdAt).toLocaleDateString('hi-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : ''}
                          </span>
                        </div>

                        <h3 className="posts-title">{post.title}</h3>

                        <div
                          className="posts-rich-preview"
                          dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                        />

                        <div className="posts-card-footer">
                          {plainText.length > 140 && (
                            <button
                              type="button"
                              className="posts-readmore-btn"
                              onClick={() => setSelectedPost(post)}
                            >
                              <i className="fa-solid fa-book-open"></i> पूरा विवरण पढ़ें
                            </button>
                          )}

                          {ctaTarget && (
                            isInternal ? (
                              <Link to={ctaTarget} className="posts-cta-btn">
                                {post.ctaText || 'आगे देखें'} <i className="fa-solid fa-arrow-right"></i>
                              </Link>
                            ) : (
                              <a
                                href={ctaTarget}
                                target={ctaTarget.startsWith('http') ? '_blank' : undefined}
                                rel={ctaTarget.startsWith('http') ? 'noopener noreferrer' : undefined}
                                className="posts-cta-btn"
                              >
                                {post.ctaText || 'जानकारी देखें'} <i className="fa-solid fa-arrow-right"></i>
                              </a>
                            )
                          )}
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {posts.length > 1 && (
              <div className="posts-dots">
                {posts.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`posts-dot ${idx === activeIndex ? 'active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Slide ${idx + 1}: ${p.title}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Free Email Notification Subscribe Bar */}
        <form className="posts-subscribe-bar" onSubmit={handleSubscribe}>
          <div className="posts-subscribe-info">
            <i className="fa-solid fa-envelope-open-text"></i>
            <div>
              <strong>नए अपडेट की ईमेल सूचना पाएं (Free)</strong>
              <span>छत्तीसगढ़ ग्रामीण साधना केंद्र के नए पोस्ट व विशेष अपडेट सीधे ईमेल पर प्राप्त करें।</span>
            </div>
          </div>
          <div className="posts-subscribe-inputs">
            <input
              type="email"
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              placeholder="आपका ईमेल पता दर्ज करें..."
              required
            />
            <button type="submit" disabled={subSaving}>
              {subSaving ? 'Saving...' : 'Subscribe Free'}
            </button>
          </div>
          {subStatus && <div className="posts-subscribe-msg">{subStatus}</div>}
        </form>
      </div>

      {/* Full Post Modal */}
      {selectedPost && (
        <div className="posts-modal-overlay" onClick={() => setSelectedPost(null)}>
          <div className="posts-modal" onClick={(e) => e.stopPropagation()}>
            <div className="posts-modal-head">
              <div>
                <span className="posts-tag">{selectedPost.badge || 'नया अपडेट'}</span>
                {formatPriceLabel(selectedPost.price, selectedPost.priceNote) && (
                  <span className="posts-price-tag" style={{ marginLeft: '8px' }}>
                    {formatPriceLabel(selectedPost.price, selectedPost.priceNote)}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="posts-modal-close"
                onClick={() => setSelectedPost(null)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <h3 className="posts-modal-title">{selectedPost.title}</h3>
            {selectedPost.imageUrl && (
              <img src={selectedPost.imageUrl} alt={selectedPost.title} className="posts-modal-img" />
            )}
            <div
              className="posts-modal-content"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(selectedPost.contentHtml || '') }}
            />
          </div>
        </div>
      )}
    </section>
  );
}

export default Posts;
