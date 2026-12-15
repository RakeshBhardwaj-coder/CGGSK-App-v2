import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../../../firebase.js';

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ align: [] }],
    ['link', 'clean'],
  ],
};

const quillFormats = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'blockquote',
  'color',
  'background',
  'list',
  'align',
  'link',
];

const DEFAULT_EMAIL_TEMPLATE = {
  subject: 'छत्तीसगढ़ ग्रामीण साधना केंद्र — नवीन अपडेट: {{title}}',
  body: `सादर प्रणाम {{userName}},

छत्तीसगढ़ ग्रामीण साधना केंद्र परिवार की ओर से आपको हार्दिक धन्यवाद एवं आभार (Gratitude)!

हमें यह बताते हुए अत्यंत प्रसन्नता हो रही है कि हमारी वेबसाइट पर एक नई विशेष जानकारी / अद्यतन जोड़ा गया है:

📌 शीर्षक: {{title}}
💰 शुल्क / मूल्य: {{price}}

📝 विवरण:
{{details}}

पूरी जानकारी देखने के लिए वेबसाइट पर जाएँ:
{{websiteUrl}}

आपकी श्रद्धा और विश्वास के लिए पुनः आभार।

सधन्यवाद,
छत्तीसगढ़ ग्रामीण साधना केंद्र`,
  appsScriptUrl: '',
  autoSendOnPublish: false,
  emailjsServiceId: '',
  emailjsTemplateId: '',
  emailjsPublicKey: '',
};

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var recipients = data.recipients || [];
  recipients.forEach(function(email) {
    MailApp.sendEmail({
      to: email,
      subject: data.subject,
      body: data.body
    });
  });
  return ContentService.createTextOutput(JSON.stringify({ ok: true, count: recipients.length }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

const stripHtml = (html) => {
  if (!html) return '';
  return html
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const compressImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      let q = 0.82;
      let out = canvas.toDataURL('image/jpeg', q);
      while (out.length > 520000 && q > 0.4) {
        q -= 0.1;
        out = canvas.toDataURL('image/jpeg', q);
      }
      resolve(out);
    };
    img.onerror = reject;
    img.src = src;
  });

function AdminPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPost, setSavingPost] = useState(false);

  // Post editor state
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState('नया अपडेट • New Update');
  const [price, setPrice] = useState('');
  const [priceNote, setPriceNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [ctaText, setCtaText] = useState('पंजीकरण / अधिक जानकारी');
  const [ctaLink, setCtaLink] = useState('/registration');
  const [contentHtml, setContentHtml] = useState('');
  const [status, setStatus] = useState('published');
  const [postNotice, setPostNotice] = useState('');

  // Email template & recipients state
  const [emailConfig, setEmailConfig] = useState(DEFAULT_EMAIL_TEMPLATE);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateNotice, setTemplateNotice] = useState('');
  const [recipients, setRecipients] = useState([]);
  const [selectedEmails, setSelectedEmails] = useState([]);
  const [extraEmailInput, setExtraEmailInput] = useState('');
  const [notifyPost, setNotifyPost] = useState(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSendResult, setEmailSendResult] = useState('');
  const [showAppsScriptHelp, setShowAppsScriptHelp] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [postsSnap, tplSnap, usersSnap, regsSnap, subsSnap] = await Promise.all([
        getDocs(collection(db, 'posts')),
        getDoc(doc(db, 'settings', 'postEmailTemplate')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'registrations')),
        getDocs(collection(db, 'postSubscribers')),
      ]);

      const postList = postsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || a.updatedAt || 0));
      setPosts(postList);
      if (postList.length > 0) setNotifyPost(postList[0]);

      if (tplSnap.exists()) {
        setEmailConfig({ ...DEFAULT_EMAIL_TEMPLATE, ...tplSnap.data() });
      }

      // Collect unique user emails from users + registrations + subscribers
      const emailMap = new Map();
      const registerEmail = (rawEmail, name, source) => {
        const clean = String(rawEmail || '').trim().toLowerCase();
        if (!clean || !clean.includes('@')) return;
        if (!emailMap.has(clean)) {
          emailMap.set(clean, { email: clean, name: name || clean.split('@')[0], source });
        }
      };

      usersSnap.docs.forEach((d) => {
        const u = d.data();
        registerEmail(u.email, u.name, 'User');
      });
      regsSnap.docs.forEach((d) => {
        const r = d.data();
        registerEmail(r.yourEmail || r.accountEmail, r.studentFullName, 'Registration');
      });
      subsSnap.docs.forEach((d) => {
        const s = d.data();
        registerEmail(s.email, s.name, 'Subscriber');
      });

      const recList = Array.from(emailMap.values());
      setRecipients(recList);
      setSelectedEmails(recList.map((r) => r.email));
    } catch (err) {
      console.error('Error loading posts & email settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const compressed = await compressImage(reader.result);
        setImageUrl(compressed);
      } catch {
        alert('Image load karne mein problem aayi.');
      }
    };
    reader.readAsDataURL(file);
  };

  const resetPostForm = () => {
    setEditingId(null);
    setTitle('');
    setBadge('नया अपडेट • New Update');
    setPrice('');
    setPriceNote('');
    setImageUrl('');
    setCtaText('पंजीकरण / अधिक जानकारी');
    setCtaLink('/registration');
    setContentHtml('');
    setStatus('published');
  };

  const buildRenderedEmail = (postObj, recipientName = 'साधक / मित्र') => {
    const postTitle = postObj?.title || title || 'नया अपडेट';
    const rawPrice = String(postObj?.price ?? price ?? '').trim();
    const renderedPrice = !rawPrice
      ? 'निःशुल्क / सूचना'
      : rawPrice === '0' || rawPrice.toLowerCase() === 'free'
      ? 'निःशुल्क (Free)'
      : rawPrice.startsWith('₹')
      ? rawPrice
      : `₹${rawPrice}`;
    const detailsText = stripHtml(postObj?.contentHtml ?? contentHtml ?? '') || 'विवरण देखने के लिए वेबसाइट पर जाएँ।';
    const siteUrl = `${window.location.origin}/#posts`;

    const applyVars = (str) =>
      String(str || '')
        .replace(/\{\{title\}\}/g, postTitle)
        .replace(/\{\{price\}\}/g, renderedPrice)
        .replace(/\{\{details\}\}/g, detailsText)
        .replace(/\{\{userName\}\}/g, recipientName)
        .replace(/\{\{websiteUrl\}\}/g, siteUrl);

    return {
      subject: applyVars(emailConfig.subject),
      body: applyVars(emailConfig.body),
    };
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('कृपया पोस्ट का शीर्षक (Title) लिखें।');
      return;
    }

    try {
      setSavingPost(true);
      setPostNotice('');
      const nowIso = new Date().toISOString();

      const payload = {
        title: title.trim(),
        badge: badge.trim() || 'नया अपडेट',
        price: price.trim(),
        priceNote: priceNote.trim(),
        imageUrl: imageUrl.trim(),
        ctaText: ctaText.trim(),
        ctaLink: ctaLink.trim(),
        contentHtml,
        status,
        updatedAt: nowIso,
      };

      let savedPost;
      if (editingId) {
        await updateDoc(doc(db, 'posts', editingId), payload);
        savedPost = { id: editingId, ...payload };
        setPosts((prev) => prev.map((p) => (p.id === editingId ? savedPost : p)));
        setPostNotice('पोस्ट सफलतापूर्वक अपडेट हो गया है और वेबसाइट पर लाइव दिख रहा है।');
      } else {
        const docRef = await addDoc(collection(db, 'posts'), {
          ...payload,
          createdAt: nowIso,
        });
        savedPost = { id: docRef.id, ...payload, createdAt: nowIso };
        setPosts((prev) => [savedPost, ...prev]);
        setPostNotice('नया पोस्ट Firebase में सेव हो गया है और वेबसाइट स्लाइडर में लाइव दिख रहा है!');
      }

      setNotifyPost(savedPost);

      // Auto-send via free Apps Script if configured & enabled and published
      if (status === 'published' && emailConfig.autoSendOnPublish && emailConfig.appsScriptUrl?.trim()) {
        await dispatchViaAppsScript(savedPost);
      }

      resetPostForm();
    } catch (err) {
      console.error('Error saving post:', err);
      alert('Firebase में सेव करने में त्रुटि: ' + (err?.message || ''));
    } finally {
      setSavingPost(false);
    }
  };

  const handleEditPost = (post) => {
    setEditingId(post.id);
    setTitle(post.title || '');
    setBadge(post.badge || 'नया अपडेट • New Update');
    setPrice(post.price || '');
    setPriceNote(post.priceNote || '');
    setImageUrl(post.imageUrl || '');
    setCtaText(post.ctaText || '');
    setCtaLink(post.ctaLink || '');
    setContentHtml(post.contentHtml || '');
    setStatus(post.status || 'published');
    setNotifyPost(post);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Kya aap "${post.title}" post ko delete karna chahte hain?`)) return;
    try {
      await deleteDoc(doc(db, 'posts', post.id));
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      if (notifyPost?.id === post.id) setNotifyPost(null);
    } catch (err) {
      console.error('Delete post error:', err);
      alert('Delete karne mein error aayi.');
    }
  };

  const handleSaveEmailTemplate = async (e) => {
    e.preventDefault();
    try {
      setSavingTemplate(true);
      setTemplateNotice('');
      await setDoc(
        doc(db, 'settings', 'postEmailTemplate'),
        {
          ...emailConfig,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setTemplateNotice('Hindi Email Template aur Free Delivery settings save ho gayi hain!');
    } catch (err) {
      console.error('Save template error:', err);
      setTemplateNotice('Error: ' + (err?.message || 'Permission denied'));
    } finally {
      setSavingTemplate(false);
    }
  };

  const getAllTargetEmails = () => {
    const extras = extraEmailInput
      .split(/[,\s;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes('@'));
    return Array.from(new Set([...selectedEmails, ...extras]));
  };

  const dispatchViaAppsScript = async (targetPost = notifyPost) => {
    const targetEmails = getAllTargetEmails();
    const webhookUrl = (emailConfig.appsScriptUrl || '').trim();
    if (!webhookUrl) {
      setEmailSendResult('कृपया पहले Google Apps Script Web App URL दर्ज करें या नीचे Free Gmail/Mailto विकल्प का उपयोग करें।');
      return;
    }
    if (targetEmails.length === 0) {
      setEmailSendResult('कोई प्राप्तकर्ता ईमेल चयनित नहीं है।');
      return;
    }

    try {
      setSendingEmail(true);
      setEmailSendResult('');
      const { subject, body } = buildRenderedEmail(targetPost);
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          recipients: targetEmails,
          subject,
          body,
        }),
      });
      setEmailSendResult(`Apps Script के माध्यम से ${targetEmails.length} उपयोगकर्ताओं को निःशुल्क ईमेल सूचना भेजने का अनुरोध भेजा गया!`);
    } catch (err) {
      console.error('Apps Script dispatch error:', err);
      setEmailSendResult('Apps Script भेजने में त्रुटि: ' + (err?.message || ''));
    } finally {
      setSendingEmail(false);
    }
  };

  const dispatchViaEmailJS = async (targetPost = notifyPost) => {
    const targetEmails = getAllTargetEmails();
    const { emailjsServiceId, emailjsTemplateId, emailjsPublicKey } = emailConfig;
    if (!emailjsServiceId || !emailjsTemplateId || !emailjsPublicKey) {
      setEmailSendResult('EmailJS Service ID, Template ID aur Public Key bharna zaroori hai.');
      return;
    }
    if (targetEmails.length === 0) {
      setEmailSendResult('कोई प्राप्तकर्ता ईमेल चयनित नहीं है।');
      return;
    }

    try {
      setSendingEmail(true);
      setEmailSendResult('');
      let sentCount = 0;
      for (const recipientEmail of targetEmails) {
        const recObj = recipients.find((r) => r.email === recipientEmail);
        const { subject, body } = buildRenderedEmail(targetPost, recObj?.name || 'साधक');
        const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: emailjsServiceId.trim(),
            template_id: emailjsTemplateId.trim(),
            user_id: emailjsPublicKey.trim(),
            template_params: {
              to_email: recipientEmail,
              to_name: recObj?.name || 'साधक',
              subject,
              message: body,
            },
          }),
        });
        if (res.ok) sentCount += 1;
      }
      setEmailSendResult(`EmailJS (Free) se ${sentCount}/${targetEmails.length} users ko email bhej diya gaya!`);
    } catch (err) {
      console.error('EmailJS error:', err);
      setEmailSendResult('EmailJS error: ' + (err?.message || ''));
    } finally {
      setSendingEmail(false);
    }
  };

  const targetEmailsForLinks = getAllTargetEmails();
  const gmailComposeUrl =
    targetEmailsForLinks.length > 0
      ? `https://mail.google.com/mail/?view=cm&fs=1&bcc=${encodeURIComponent(
          targetEmailsForLinks.join(',')
        )}&su=${encodeURIComponent(buildRenderedEmail(notifyPost).subject)}&body=${encodeURIComponent(
          buildRenderedEmail(notifyPost).body
        )}`
      : '#';

  const mailtoUrl =
    targetEmailsForLinks.length > 0
      ? `mailto:?bcc=${encodeURIComponent(
          targetEmailsForLinks.join(',')
        )}&subject=${encodeURIComponent(buildRenderedEmail(notifyPost).subject)}&body=${encodeURIComponent(
          buildRenderedEmail(notifyPost).body
        )}`
      : '#';

  const copyHindiEmailText = () => {
    const { subject, body } = buildRenderedEmail(notifyPost);
    navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`);
    setEmailSendResult('Hindi Email Subject & Gratitude Message clipboard mein copy ho gaya!');
  };

  const copyAllRecipientEmails = () => {
    const targetEmails = getAllTargetEmails();
    navigator.clipboard?.writeText(targetEmails.join(', '));
    setEmailSendResult(`${targetEmails.length} user emails copy ho gaye!`);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px', color: '#4f46e5', fontWeight: 'bold' }}>
        Loading Posts & Notification Manager...
      </div>
    );
  }

  const previewRendered = buildRenderedEmail(notifyPost);

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* 1. ADD / EDIT POST WITH RICH TEXT */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '20px', color: '#0f172a' }}>
              <i className="fa-solid fa-newspaper" style={{ color: '#4f46e5', marginRight: '8px' }}></i>
              {editingId ? 'Edit Post / Update' : 'Add New Post / Update (Auto-Sliding on Website)'}
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
              Nayi jankari, price aur rich text details add karein — Firebase mein save hote hi website ke Posts slider mein live dikhega.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetPostForm} style={btnSecondary}>
              + Create New Post
            </button>
          )}
        </div>

        {postNotice && (
          <div style={successBanner}>{postNotice}</div>
        )}

        <form onSubmit={handleSavePost} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={grid2}>
            <div>
              <label style={labelStyle}>Post Title / शीर्षक *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="उदा. नवरात्रि विशेष शक्ति साधना शिविर"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Category / Badge Tag</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="नया अपडेट • New Update"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Price / शुल्क (₹ ya Free — Optional)</label>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="उदा. 501 या Free"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Price Note (Optional)</label>
              <input
                type="text"
                value={priceNote}
                onChange={(e) => setPriceNote(e.target.value)}
                placeholder="उदा. सीमित समय के लिए / प्रति व्यक्ति"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Button Text (Optional)</label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                placeholder="पंजीकरण करें"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Button Link (/registration, #sadhna, or URL)</label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                placeholder="/registration"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Banner Image URL or Upload (Optional)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  value={imageUrl.startsWith('data:') ? '(Uploaded Image)' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... ya file upload karein"
                  style={inputStyle}
                />
                <input type="file" accept="image/*" onChange={handleImageFile} style={{ maxWidth: '175px', fontSize: '12px' }} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Visibility Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={inputStyle}>
                <option value="published">Published (Show in Website Slider)</option>
                <option value="draft">Draft (Hidden from Website)</option>
              </select>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Post Details (Rich Text Editor)</label>
            <div style={{ background: '#fff', borderRadius: '8px' }}>
              <ReactQuill
                theme="snow"
                value={contentHtml}
                onChange={setContentHtml}
                modules={quillModules}
                formats={quillFormats}
                placeholder="नई जानकारी, विशेषताएँ, नियम व अन्य विवरण यहाँ लिखें..."
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="submit" disabled={savingPost} style={btnPrimary}>
              <i className={`fa-solid ${savingPost ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'}`} style={{ marginRight: '8px' }}></i>
              {savingPost ? 'Saving to Firebase...' : editingId ? 'Update Post' : 'Publish Post to Website'}
            </button>
          </div>
        </form>
      </div>

      {/* 2. PUBLISHED / SAVED POSTS LIST */}
      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 14px', fontSize: '18px', color: '#0f172a' }}>
          Saved Posts ({posts.length})
        </h3>

        {posts.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
            Abhi koi post add nahi kiya gaya hai. Upar form se pehla post publish karein.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '14px' }}>
            {posts.map((post) => (
              <div key={post.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '999px', background: '#eef2ff', color: '#4f46e5' }}>
                    {post.badge || 'Update'}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: post.status === 'draft' ? '#fef3c7' : '#dcfce7',
                    color: post.status === 'draft' ? '#b45309' : '#15803d',
                  }}>
                    {post.status === 'draft' ? 'Draft' : 'Published'}
                  </span>
                </div>
                <strong style={{ fontSize: '15px', color: '#0f172a' }}>{post.title}</strong>
                {post.price && (
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#15803d' }}>
                    Price: {post.price.startsWith('₹') || post.price.toLowerCase() === 'free' ? post.price : `₹${post.price}`} {post.priceNote ? `(${post.priceNote})` : ''}
                  </div>
                )}
                <div style={{ fontSize: '12.5px', color: '#475569', maxHeight: '54px', overflow: 'hidden' }}>
                  {stripHtml(post.contentHtml) || 'No details'}
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '6px' }}>
                  <button type="button" onClick={() => handleEditPost(post)} style={btnSmall}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifyPost(post);
                      setEmailSendResult('');
                    }}
                    style={{ ...btnSmall, background: '#0891b2', color: '#fff', border: 'none' }}
                  >
                    Email Users
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post)}
                    style={{ ...btnSmall, background: '#fee2e2', color: '#dc2626', border: 'none' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. EDITABLE HINDI GRATITUDE EMAIL TEMPLATE & FREE NOTIFICATION DISPATCH */}
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: '20px', color: '#0f172a' }}>
          <i className="fa-solid fa-envelope-circle-check" style={{ color: '#0891b2', marginRight: '8px' }}></i>
          Free User Email Notification (Editable Hindi Gratitude Template)
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#64748b' }}>
          Yahan aap छत्तीसगढ़ ग्रामीण साधना केंद्र ka Hindi gratitude email template edit aur save kar sakte hain aur sabhi registered users ko bilkul FREE email bhej sakte hain.
        </p>

        {templateNotice && <div style={successBanner}>{templateNotice}</div>}

        <form onSubmit={handleSaveEmailTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '22px' }}>
          <div>
            <label style={labelStyle}>Editable Email Subject (Hindi)</label>
            <input
              type="text"
              value={emailConfig.subject}
              onChange={(e) => setEmailConfig((prev) => ({ ...prev, subject: e.target.value }))}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>
              Editable Hindi Gratitude Email Body (Placeholders: {'{{userName}}'}, {'{{title}}'}, {'{{price}}'}, {'{{details}}'}, {'{{websiteUrl}}'})
            </label>
            <textarea
              rows={9}
              value={emailConfig.body}
              onChange={(e) => setEmailConfig((prev) => ({ ...prev, body: e.target.value }))}
              style={{ ...inputStyle, fontFamily: 'inherit', lineHeight: '1.6' }}
            />
          </div>

          {/* Optional Free Automation Config (Google Apps Script / EmailJS) */}
          <div style={{ padding: '14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#1e293b', marginBottom: '8px' }}>
              Optional: Free Auto-Send Setup (Google Apps Script / EmailJS Free Plan)
            </div>
            <div style={grid2}>
              <div>
                <label style={labelStyle}>Google Apps Script Web App URL (100% Free Gmail)</label>
                <input
                  type="url"
                  value={emailConfig.appsScriptUrl || ''}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, appsScriptUrl: e.target.value }))}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  style={inputStyle}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', paddingBottom: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(emailConfig.autoSendOnPublish)}
                    onChange={(e) => setEmailConfig((prev) => ({ ...prev, autoSendOnPublish: e.target.checked }))}
                  />
                  Auto-send via Apps Script when publishing a new post
                </label>
              </div>
            </div>

            <div style={{ marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => setShowAppsScriptHelp((p) => !p)}
                style={{ background: 'none', border: 'none', color: '#4f46e5', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer', padding: 0 }}
              >
                {showAppsScriptHelp ? '▾ Hide Free Google Apps Script Code' : '▸ Show Free 1-Minute Google Apps Script Code (No Cost / No Paid API)'}
              </button>
              {showAppsScriptHelp && (
                <div style={{ marginTop: '8px', background: '#0f172a', color: '#e2e8f0', padding: '12px', borderRadius: '8px', fontSize: '12px' }}>
                  <div style={{ marginBottom: '6px', color: '#94a3b8' }}>
                    script.google.com par naya project banakar ye code paste karein → Deploy → Web app (Execute as: Me, Who has access: Anyone) aur URL upar paste karein:
                  </div>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>{APPS_SCRIPT_SNIPPET}</pre>
                </div>
              )}
            </div>

            <div style={{ ...grid2, marginTop: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <div>
                <label style={labelStyle}>EmailJS Service ID (Optional Free Tier)</label>
                <input
                  type="text"
                  value={emailConfig.emailjsServiceId || ''}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, emailjsServiceId: e.target.value }))}
                  placeholder="service_xxxx"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>EmailJS Template ID</label>
                <input
                  type="text"
                  value={emailConfig.emailjsTemplateId || ''}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, emailjsTemplateId: e.target.value }))}
                  placeholder="template_xxxx"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>EmailJS Public Key</label>
                <input
                  type="text"
                  value={emailConfig.emailjsPublicKey || ''}
                  onChange={(e) => setEmailConfig((prev) => ({ ...prev, emailjsPublicKey: e.target.value }))}
                  placeholder="public_key"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={savingTemplate} style={btnPrimary}>
              {savingTemplate ? 'Saving Template...' : 'Save Hindi Email Template'}
            </button>
          </div>
        </form>

        {/* SEND NOTIFICATION PANEL */}
        <div style={{ borderTop: '2px solid #e2e8f0', paddingTop: '18px' }}>
          <h3 style={{ margin: '0 0 10px', fontSize: '16px', color: '#0f172a' }}>
            Send Notification for Post:{' '}
            <span style={{ color: '#4f46e5' }}>{notifyPost?.title || '(Current Draft / Latest Post)'}</span>
          </h3>

          {posts.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <label style={labelStyle}>Select Post to Notify Users About:</label>
              <select
                value={notifyPost?.id || ''}
                onChange={(e) => {
                  const found = posts.find((p) => p.id === e.target.value);
                  if (found) setNotifyPost(found);
                }}
                style={inputStyle}
              >
                {posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.price ? `(${p.price})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Recipients Selection */}
          <div style={{ marginBottom: '14px', padding: '12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontSize: '13px', color: '#1e293b' }}>
                Recipients ({getAllTargetEmails().length} selected out of {recipients.length} saved users)
              </strong>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setSelectedEmails(recipients.map((r) => r.email))} style={btnSmall}>
                  Select All
                </button>
                <button type="button" onClick={() => setSelectedEmails([])} style={btnSmall}>
                  Clear
                </button>
              </div>
            </div>

            {recipients.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '110px', overflowY: 'auto', marginBottom: '10px' }}>
                {recipients.map((r) => {
                  const checked = selectedEmails.includes(r.email);
                  return (
                    <label
                      key={r.email}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: checked ? '#eef2ff' : '#fff',
                        border: `1px solid ${checked ? '#a5b4fc' : '#cbd5e1'}`,
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedEmails((prev) =>
                            checked ? prev.filter((x) => x !== r.email) : [...prev, r.email]
                          )
                        }
                      />
                      <span>{r.email}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <input
              type="text"
              value={extraEmailInput}
              onChange={(e) => setExtraEmailInput(e.target.value)}
              placeholder="Extra emails (comma separated)..."
              style={inputStyle}
            />
          </div>

          {/* Live Preview */}
          <div style={{ marginBottom: '14px', padding: '14px', borderRadius: '10px', background: '#fffbeb', border: '1px solid #fde68a' }}>
            <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#92400e', marginBottom: '6px', textTransform: 'uppercase' }}>
              Live Hindi Email Preview
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' }}>
              Subject: {previewRendered.subject}
            </div>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px', color: '#1e293b', lineHeight: '1.6' }}>
              {previewRendered.body}
            </pre>
          </div>

          {emailSendResult && <div style={successBanner}>{emailSendResult}</div>}

          {/* Free Send Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <a
              href={gmailComposeUrl}
              target={targetEmailsForLinks.length > 0 ? '_blank' : undefined}
              rel={targetEmailsForLinks.length > 0 ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (targetEmailsForLinks.length === 0) {
                  e.preventDefault();
                  setEmailSendResult('कृपया कम से कम 1 उपयोगकर्ता का ईमेल चुनें।');
                }
              }}
              style={{ ...btnPrimary, background: '#ea4335', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              <i className="fa-brands fa-google" style={{ marginRight: '7px' }}></i>
              Send Free via Gmail (BCC All Users)
            </a>

            <a
              href={mailtoUrl}
              onClick={(e) => {
                if (targetEmailsForLinks.length === 0) {
                  e.preventDefault();
                  setEmailSendResult('कृपया कम से कम 1 उपयोगकर्ता का ईमेल चुनें।');
                }
              }}
              style={{ ...btnSecondary, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              <i className="fa-solid fa-envelope" style={{ marginRight: '7px' }}></i>
              Open Default Mail App (Free)
            </a>

            {emailConfig.appsScriptUrl?.trim() && (
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => dispatchViaAppsScript(notifyPost)}
                style={{ ...btnPrimary, background: '#059669' }}
              >
                <i className="fa-solid fa-paper-plane" style={{ marginRight: '7px' }}></i>
                {sendingEmail ? 'Sending...' : 'Auto-Send via Apps Script (Free)'}
              </button>
            )}

            {emailConfig.emailjsServiceId?.trim() && (
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => dispatchViaEmailJS(notifyPost)}
                style={{ ...btnPrimary, background: '#0891b2' }}
              >
                Send via EmailJS (Free)
              </button>
            )}

            <button type="button" onClick={copyHindiEmailText} style={btnSecondary}>
              <i className="fa-solid fa-copy" style={{ marginRight: '6px' }}></i>
              Copy Hindi Message
            </button>

            <button type="button" onClick={copyAllRecipientEmails} style={btnSecondary}>
              <i className="fa-solid fa-users" style={{ marginRight: '6px' }}></i>
              Copy All Emails
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const cardStyle = {
  background: '#fff',
  borderRadius: '14px',
  border: '1px solid #e2e8f0',
  padding: '24px',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

const grid2 = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
  gap: '14px',
};

const labelStyle = {
  display: 'block',
  fontSize: '12.5px',
  fontWeight: '600',
  color: '#334155',
  marginBottom: '5px',
};

const inputStyle = {
  width: '100%',
  padding: '9px 11px',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  fontSize: '13.5px',
  boxSizing: 'border-box',
};

const btnPrimary = {
  padding: '10px 20px',
  borderRadius: '8px',
  border: 'none',
  background: '#4f46e5',
  color: '#fff',
  fontWeight: '700',
  fontSize: '13.5px',
  cursor: 'pointer',
};

const btnSecondary = {
  padding: '9px 16px',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  background: '#f8fafc',
  color: '#1e293b',
  fontWeight: '600',
  fontSize: '13px',
  cursor: 'pointer',
};

const btnSmall = {
  padding: '5px 10px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  background: '#fff',
  color: '#1e293b',
  fontWeight: '600',
  fontSize: '12px',
  cursor: 'pointer',
};

const successBanner = {
  padding: '11px 14px',
  borderRadius: '8px',
  background: '#ecfdf5',
  border: '1px solid #a7f3d0',
  color: '#047857',
  fontSize: '13px',
  fontWeight: '600',
  marginBottom: '14px',
};

export default AdminPosts;
