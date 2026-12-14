import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { auth, db } from '../../firebase.js';
import './registration.css';

const FALLBACK_SADHNA_COURSES = [
  'ध्यान साधना (Dhyan Sadhna)',
  'मंत्र साधना (Mantra Sadhna)',
  'शक्ति साधना (Shakti Sadhna)',
  'गुरु दीक्षा मार्गदर्शन (Guru Diksha)',
];

const DEFAULT_RULES_CONFIG = {
  title: 'नियम एवं शर्तें (Rules & Conditions)',
  subtitle: 'पंजीकरण एवं साधना प्रवेश हेतु आवश्यक दिशा-निर्देश',
  rules: [
    'साधना पाठ्यक्रम में प्रवेश पूर्णतः स्वेच्छा एवं अनुशासन पर आधारित है।',
    'आवेदन पत्र में दी गई सभी जानकारियाँ एवं दस्तावेज़ (आधार/फोटो) सत्य एवं स्पष्ट होने चाहिए।',
    'गुरु मार्गदर्शन एवं केंद्र द्वारा निर्धारित नियमों का पालन करना अनिवार्य होगा।',
    'शुल्क/शक्ति राशि एवं प्रक्रिया की सभी शर्तें पंजीकरण से पूर्व भली-भाँति समझ ली गई हैं।',
    'अपूर्ण या गलत जानकारी पाए जाने पर पंजीकरण निरस्त किया जा सकता है।',
  ],
  footerNote: 'मैंने उपरोक्त सभी नियम एवं शर्तें ध्यानपूर्वक पढ़ी व समझी हैं और मैं इनका पालन करने हेतु सहमत हूँ।',
};

const getTodayISO = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const buildEmptyForm = (user, preselectedCourse = '') => ({
  accountEmail: user?.email || '',
  studentFullName: user?.displayName || '',
  fatherName: '',
  motherName: '',
  aadhaarNumber: '',
  dob: '',
  phoneNumber: '',
  parentPhoneNumber: '',
  yourEmail: user?.email || '',
  address: '',
  panNumber: '',
  gender: '',
  courseSelection: preselectedCourse || '',
  customCourseName: '',
  photoDataUrl: '',
  registrationDate: getTodayISO(),
  acceptedTerms: false,
});

// Helper to compress image via canvas so base64 safely fits Firestore 1 MB doc limit
const compressImageToDataUrl = (source, maxDim = 720, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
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
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      let q = quality;
      let dataUrl = canvas.toDataURL('image/jpeg', q);
      while (dataUrl.length > 560000 && q > 0.4) {
        q -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', q);
      }
      resolve(dataUrl);
    };
    img.onerror = () => reject(new Error('Failed to process image.'));
    img.src = source;
  });

function RegistrationForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCourse = searchParams.get('course') || '';

  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const [courseOptions, setCourseOptions] = useState(FALLBACK_SADHNA_COURSES);
  const [rulesConfig, setRulesConfig] = useState(DEFAULT_RULES_CONFIG);

  const [loadingRecord, setLoadingRecord] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState(() => buildEmptyForm(null, preselectedCourse));
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [existingDocId, setExistingDocId] = useState(null);
  const [isEditingSubmitted, setIsEditingSubmitted] = useState(false);

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [photoInfoText, setPhotoInfoText] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const loadSharedMetadata = async () => {
      try {
        const [courseSnap, rulesSnap] = await Promise.all([
          getDocs(collection(db, 'courses')),
          getDoc(doc(db, 'settings', 'registrationRules')),
        ]);

        const titles = courseSnap.docs
          .map((d) => d.data())
          .filter((c) => (c.visibility || 'public') === 'public' && c.title)
          .map((c) => c.title.trim());

        const uniqueTitles = Array.from(new Set(titles));
        if (uniqueTitles.length > 0) {
          setCourseOptions(uniqueTitles);
        }

        if (rulesSnap.exists()) {
          const rData = rulesSnap.data();
          setRulesConfig({
            title: rData.title || DEFAULT_RULES_CONFIG.title,
            subtitle: rData.subtitle !== undefined ? rData.subtitle : DEFAULT_RULES_CONFIG.subtitle,
            rules: Array.isArray(rData.rules) && rData.rules.length > 0 ? rData.rules : DEFAULT_RULES_CONFIG.rules,
            footerNote: rData.footerNote !== undefined ? rData.footerNote : DEFAULT_RULES_CONFIG.footerNote,
          });
        }
      } catch (err) {
        console.warn('Metadata fallback in use:', err?.message);
      }
    };

    loadSharedMetadata();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user || null);
      setAuthChecking(false);

      if (!user) {
        setSubmittedRecord(null);
        setExistingDocId(null);
        setIsEditingSubmitted(false);
        return;
      }

      setLoadingRecord(true);
      try {
        // First check deterministic doc keyed by UID
        const directRef = doc(db, 'registrations', user.uid);
        const directSnap = await getDoc(directRef);

        let recordData = null;
        let docId = null;

        if (directSnap.exists()) {
          recordData = directSnap.data();
          docId = directSnap.id;
        } else {
          // Fallback query if created with auto-generated ID
          const q = query(collection(db, 'registrations'), where('userId', '==', user.uid));
          const qSnap = await getDocs(q);
          if (!qSnap.empty) {
            recordData = qSnap.docs[0].data();
            docId = qSnap.docs[0].id;
          }
        }

        if (recordData) {
          setExistingDocId(docId);
          setSubmittedRecord({ id: docId, ...recordData });
          setFormData({
            ...buildEmptyForm(user, preselectedCourse),
            ...recordData,
            accountEmail: recordData.accountEmail || user.email || '',
            acceptedTerms: true,
          });
        } else {
          setExistingDocId(null);
          setSubmittedRecord(null);
          setFormData(buildEmptyForm(user, preselectedCourse));
        }
      } catch (err) {
        console.error('Error loading user registration:', err);
        setFormData(buildEmptyForm(user, preselectedCourse));
      } finally {
        setLoadingRecord(false);
      }
    });

    return () => {
      unsubscribe();
      stopCameraStream();
    };
  }, [preselectedCourse]);

  // Attach media stream cleanly whenever cameraOpen becomes true
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : name === 'panNumber'
          ? value.toUpperCase()
          : value,
    }));
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setCameraError('');

    const minBytes = 100 * 1024; // 100 KB
    const maxBytes = 1024 * 1024; // 1 MB

    if (file.size < minBytes || file.size > maxBytes) {
      const sizeKB = Math.round(file.size / 1024);
      setError(
        `फोटो का साइज 100 KB से 1 MB के बीच होना चाहिए (चयनित फाइल: ${sizeKB} KB)। कृपया सही साइज की फोटो चुनें।`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const rawUrl = reader.result;
        const optimizedUrl = await compressImageToDataUrl(rawUrl, 720, 0.85);
        setFormData((prev) => ({ ...prev, photoDataUrl: optimizedUrl }));
        setPhotoInfoText(`Selected: ${file.name} (${Math.round(file.size / 1024)} KB)`);
      } catch {
        setError('फोटो प्रोसेस करने में समस्या आई। कृपया दूसरी इमेज चुनें।');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStartCamera = async () => {
    setCameraError('');
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('आपका ब्राउज़र लाइव कैमरा सपोर्ट नहीं करता। कृपया "Select Photo" विकल्प का उपयोग करें।');
      return;
    }
    try {
      stopCameraStream();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 900 } },
          audio: false,
        });
      } catch (constraintErr) {
        if (constraintErr?.name === 'OverconstrainedError' || constraintErr?.name === 'NotFoundError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (err) {
      console.warn('Camera notice:', err?.name || err?.message);
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'कैमरा अनुमति अस्वीकार की गई (Permission Denied)। कृपया ब्राउज़र के एड्रेस बार (Lock / Camera आइकन) से कैमरा Allow करें, या "Select Photo" बटन से फोटो अपलोड करें।'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('इस डिवाइस में कोई कैमरा नहीं मिला। कृपया "Select Photo" बटन से फोटो चुनें।');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError('कैमरा किसी अन्य ऐप में उपयोग हो रहा है। उसे बंद करके पुनः प्रयास करें या "Select Photo" चुनें।');
      } else {
        setCameraError('कैमरा शुरू नहीं हो सका। कृपया ब्राउज़र अनुमति जांचें या "Select Photo" विकल्प का उपयोग करें।');
      }
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    const canvas = document.createElement('canvas');
    const targetW = Math.min(vw, 720);
    const targetH = Math.round((vh * targetW) / vw);
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    let q = 0.82;
    while (dataUrl.length > 560000 && q > 0.4) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      q -= 0.1;
    }

    const approxKB = Math.max(100, Math.round((dataUrl.length * 0.75) / 1024));
    setFormData((prev) => ({ ...prev, photoDataUrl: dataUrl }));
    setPhotoInfoText(`Captured via Camera (~${approxKB} KB)`);
    stopCameraStream();
  };

  const resolvedCourseName =
    formData.courseSelection === '__custom__'
      ? formData.customCourseName.trim()
      : formData.courseSelection.trim();

  const validateAndSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    setError('');
    setSuccessMsg('');

    const cleanPhone = (formData.phoneNumber || '').replace(/\D/g, '');
    const cleanParentPhone = (formData.parentPhoneNumber || '').replace(/\D/g, '');
    const cleanAadhaar = (formData.aadhaarNumber || '').replace(/\D/g, '');

    if (!isEditingSubmitted) {
      if (!formData.studentFullName.trim()) {
        setError("कृपया छात्र का पूरा नाम दर्ज करें। (Please enter Student's Full Name.)");
        return;
      }
      if (!formData.fatherName.trim()) {
        setError("कृपया पिता का नाम दर्ज करें। (Please enter Father's Name.)");
        return;
      }
      if (!formData.motherName.trim()) {
        setError("कृपया माता का नाम दर्ज करें। (Please enter Mother's Name.)");
        return;
      }
      if (cleanAadhaar.length !== 12) {
        setError('कृपया सही 12 अंकों का आधार नंबर दर्ज करें। (Please enter a valid 12-digit Aadhaar Number.)');
        return;
      }
      if (!formData.dob) {
        setError('कृपया जन्म तारीख (DOB) चुनें।');
        return;
      }
      if (!formData.gender) {
        setError('कृपया लिंग (Gender) चुनें।');
        return;
      }
      if (!resolvedCourseName) {
        setError('कृपया साधना कोर्स चुनें। (Please select a Sadhna Course.)');
        return;
      }
      if (!formData.registrationDate) {
        setError('कृपया दिनांक (Date) चुनें।');
        return;
      }
    }

    if (cleanPhone.length < 10) {
      setError('कृपया सही 10 अंकों का फोन नंबर दर्ज करें। (Please enter a valid 10-digit Phone Number.)');
      return;
    }
    if (cleanParentPhone.length < 10) {
      setError("कृपया घर / अभिभावक का सही 10 अंकों का फोन नंबर दर्ज करें। (Please enter valid Parent's Number.)");
      return;
    }
    if (!formData.yourEmail.trim() || !formData.yourEmail.includes('@')) {
      setError('कृपया सही ई-मेल पता दर्ज करें। (Please enter a valid email address.)');
      return;
    }
    if (!formData.address.trim()) {
      setError('कृपया पूरा पता दर्ज करें। (Please enter full Address.)');
      return;
    }
    if (!formData.photoDataUrl) {
      setError('कृपया छात्र की फोटो अपलोड करें या कैमरे से फोटो लें। (Student Photo is required.)');
      return;
    }
    if (!isEditingSubmitted && !formData.acceptedTerms) {
      setError('कृपया नियम एवं शर्तें स्वीकार करने वाले चेकबॉक्स पर टिक करें।');
      return;
    }

    try {
      setSaving(true);
      stopCameraStream();

      const targetId = existingDocId || currentUser.uid;
      const nowIso = new Date().toISOString();

      let payload;
      if (isEditingSubmitted && submittedRecord) {
        // User Limited Edit Mode: ONLY allow updating contact, email, address & photo
        payload = {
          ...submittedRecord,
          phoneNumber: cleanPhone,
          parentPhoneNumber: cleanParentPhone,
          yourEmail: formData.yourEmail.trim(),
          address: formData.address.trim(),
          photoDataUrl: formData.photoDataUrl,
          updatedAt: nowIso,
          updatedBy: 'user',
        };
      } else {
        // Initial submission
        const referenceId =
          submittedRecord?.referenceId || `CGSK-${Date.now().toString().slice(-6)}`;

        payload = {
          userId: currentUser.uid,
          referenceId,
          timestamp: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
          updatedBy: 'user',
          accountEmail: currentUser.email || formData.accountEmail,
          studentFullName: formData.studentFullName.trim(),
          fatherName: formData.fatherName.trim(),
          motherName: formData.motherName.trim(),
          aadhaarNumber: cleanAadhaar,
          dob: formData.dob,
          phoneNumber: cleanPhone,
          parentPhoneNumber: cleanParentPhone,
          yourEmail: formData.yourEmail.trim(),
          address: formData.address.trim(),
          panNumber: (formData.panNumber || '').trim().toUpperCase(),
          gender: formData.gender,
          courseSelection: resolvedCourseName,
          photoDataUrl: formData.photoDataUrl,
          registrationDate: formData.registrationDate,
          status: 'Submitted',
        };
      }

      const { id: _omitId, ...firestoreData } = payload;
      await setDoc(doc(db, 'registrations', targetId), firestoreData, { merge: true });

      const savedObj = { id: targetId, ...firestoreData };
      setExistingDocId(targetId);
      setSubmittedRecord(savedObj);
      setFormData((prev) => ({
        ...prev,
        ...savedObj,
        acceptedTerms: true,
      }));
      setIsEditingSubmitted(false);
      setSuccessMsg(
        isEditingSubmitted
          ? 'आपके संपर्क एवं फोटो विवरण सफलतापूर्वक अपडेट हो गए हैं।'
          : 'आपका पंजीकरण सफलतापूर्वक जमा हो गया है! अब आप नीचे से प्रिंट कर सकते हैं।'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error saving registration:', err);
      setError('Firebase में डेटा सेव करने में त्रुटि आई: ' + (err?.message || 'Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleEnterUserEdit = () => {
    if (!submittedRecord) return;
    setError('');
    setSuccessMsg('');
    setFormData({
      ...buildEmptyForm(currentUser, ''),
      ...submittedRecord,
      acceptedTerms: true,
    });
    setIsEditingSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      stopCameraStream();
      await signOut(auth);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Locked field helper during user edit mode
  const isLockedField = isEditingSubmitted;

  return (
    <div className="reg-page">
      {/* Top Navigation Header (hidden on print) */}
      <header className="reg-header">
        <div className="reg-header-inner">
          <Link to="/" className="reg-brand">
            <img src="/logo.png" alt="CG Gramin Sadhna Kendra" className="reg-brand-logo" />
            <div>
              <div className="reg-brand-title">छत्तीसगढ़ ग्रामीण साधना केंद्र</div>
              <div className="reg-brand-sub">Student Registration Portal</div>
            </div>
          </Link>

          <div className="reg-header-actions">
            {currentUser && (
              <>
                <span className="reg-user-chip" title={currentUser.email}>
                  <i className="fa-solid fa-circle-user"></i>
                  <span>{currentUser.email}</span>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/purchased')}
                  className="reg-back-btn"
                >
                  <i className="fa-solid fa-table-columns"></i>
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="reg-back-btn reg-signout-btn"
                  title="Sign Out"
                >
                  <i className="fa-solid fa-right-from-bracket"></i>
                </button>
              </>
            )}
            <Link to="/" className="reg-back-btn">
              <i className="fa-solid fa-arrow-left"></i>
              <span>Home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="reg-main">
        <div className="reg-container">
          {/* Page Hero (hidden on print) */}
          <div className="reg-hero">
            <span className="reg-badge">
              <i className="fa-solid fa-file-signature"></i>
              साधना पंजीकरण फॉर्म • Official Registration
            </span>
            <h1>
              {submittedRecord && !isEditingSubmitted
                ? 'साधना पंजीकरण विवरण (Registration Slip)'
                : isEditingSubmitted
                ? 'विवरण में सीमित सुधार करें (Edit Contact & Photo)'
                : 'साधना कोर्स पंजीकरण फॉर्म'}
            </h1>
            <p>
              {submittedRecord && !isEditingSubmitted
                ? 'आपका पंजीकरण Firebase में सुरक्षित है। आप अपना विवरण देख सकते हैं, सीमित जानकारी बदल सकते हैं या नियम एवं शर्तों सहित प्रिंट कर सकते हैं।'
                : isEditingSubmitted
                ? 'सुरक्षा कारणों से केवल फोन नंबर, अभिभावक का फोन नंबर, ई-मेल, पता और छात्र फोटो ही बदले जा सकते हैं। मुख्य नाम/आधार/कोर्स केवल Admin द्वारा बदले जा सकते हैं।'
                : 'कृपया छात्र की सभी जानकारियाँ सही-सही भरें। फॉर्म जमा करने के बाद आप प्रिंट कॉपी डाउनलोड/प्रिंट कर सकेंगे।'}
            </p>
          </div>

          {authChecking || loadingRecord ? (
            <div className="reg-card reg-center-box">
              <i className="fa-solid fa-spinner fa-spin reg-spinner"></i>
              <h3>लोड हो रहा है... (Loading Account & Registration...)</h3>
            </div>
          ) : !currentUser ? (
            /* LOGIN REQUIRED GATE */
            <div className="reg-card reg-auth-gate">
              <div className="reg-auth-icon">
                <i className="fa-solid fa-lock"></i>
              </div>
              <h2>लॉगिन आवश्यक है (Login Required First)</h2>
              <p>
                पंजीकरण फॉर्म भरने, अपनी जानकारी देखने या प्रिंट करने के लिए कृपया पहले अपने खाते में लॉगिन करें।
                लॉगिन के बाद आप सीधे इसी फॉर्म पर वापस आ जाएंगे।
              </p>
              <div className="reg-auth-actions">
                <button
                  type="button"
                  onClick={() => navigate('/login?redirect=/registration')}
                  className="reg-submit-btn"
                >
                  <i className="fa-solid fa-right-to-bracket"></i>
                  Login / Create Account to Continue
                </button>
                <Link to="/" className="reg-btn-secondary">
                  ← मुख्य पृष्ठ पर लौटें
                </Link>
              </div>
            </div>
          ) : submittedRecord && !isEditingSubmitted ? (
            /* SUBMITTED & PRINTABLE REGISTRATION SHEET */
            <div className="reg-card reg-print-sheet">
              {successMsg && (
                <div className="reg-success-banner">
                  <i className="fa-solid fa-circle-check"></i>
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Official Print Header (shown prominently on Print & top of slip) */}
              <div className="reg-sheet-banner">
                <div className="reg-sheet-brand">
                  <img src="/logo.png" alt="Logo" className="reg-sheet-logo" />
                  <div>
                    <h2>छत्तीसगढ़ ग्रामीण साधना केंद्र</h2>
                    <div className="reg-sheet-sub">
                      CG Gramin Sadhna Kendra — Official Student Registration Form
                    </div>
                  </div>
                </div>
                <div className="reg-sheet-meta">
                  <div>
                    <strong>Ref ID:</strong> {submittedRecord.referenceId || submittedRecord.id}
                  </div>
                  <div>
                    <strong>Timestamp:</strong>{' '}
                    {submittedRecord.timestamp
                      ? new Date(submittedRecord.timestamp).toLocaleString('en-IN')
                      : '—'}
                  </div>
                  <div>
                    <strong>Status:</strong>{' '}
                    <span className="reg-status-pill">
                      {submittedRecord.status || 'Submitted'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top Student Identity + Photo */}
              <div className="reg-slip-top">
                <div className="reg-summary-grid reg-slip-grid">
                  <SummaryCell
                    label="Email address (Account)"
                    value={submittedRecord.accountEmail}
                  />
                  <SummaryCell
                    label="Date / दिनांक"
                    value={submittedRecord.registrationDate}
                  />
                  <SummaryCell
                    label="Student's Full Name / छात्र का पूरा नाम"
                    value={submittedRecord.studentFullName}
                    highlight
                  />
                  <SummaryCell
                    label="Course Selection / कोर्स चुनें"
                    value={submittedRecord.courseSelection}
                    highlight
                  />
                  <SummaryCell
                    label="Father's Name / पिता का नाम"
                    value={submittedRecord.fatherName}
                  />
                  <SummaryCell
                    label="Mother's Name / माता का नाम"
                    value={submittedRecord.motherName}
                  />
                  <SummaryCell
                    label="Aadhaar Number / आधार नंबर"
                    value={submittedRecord.aadhaarNumber}
                  />
                  <SummaryCell
                    label="Date of Birth (DOB) / जन्म तारीख"
                    value={submittedRecord.dob}
                  />
                  <SummaryCell
                    label="Gender / लिंग"
                    value={submittedRecord.gender}
                  />
                  <SummaryCell
                    label="PAN Number / पैन नंबर"
                    value={submittedRecord.panNumber || '—'}
                  />
                  <SummaryCell
                    label="Phone Number / फोन नंबर"
                    value={submittedRecord.phoneNumber}
                  />
                  <SummaryCell
                    label="Parent's Number / घर का फोन नंबर"
                    value={submittedRecord.parentPhoneNumber}
                  />
                  <SummaryCell
                    label="Your E-mail / आपका ई-मेल"
                    value={submittedRecord.yourEmail}
                  />
                </div>

                <div className="reg-slip-photo-col">
                  {submittedRecord.photoDataUrl ? (
                    <img
                      src={submittedRecord.photoDataUrl}
                      alt={submittedRecord.studentFullName}
                      className="reg-slip-photo"
                    />
                  ) : (
                    <div className="reg-slip-photo-empty">No Photo</div>
                  )}
                  <div className="reg-slip-photo-cap">Student Photo</div>
                </div>
              </div>

              <div className="reg-summary-message">
                <div className="reg-summary-label">Address / पूरा पता</div>
                <p className="reg-summary-message-text">{submittedRecord.address || '—'}</p>
              </div>

              {/* Admin-Configured Rules & Conditions Block (Printed on Paper!) */}
              <div className="reg-rules-box">
                <div className="reg-rules-head">
                  <h3>{rulesConfig.title}</h3>
                  {rulesConfig.subtitle && <p>{rulesConfig.subtitle}</p>}
                </div>
                <ol className="reg-rules-list">
                  {rulesConfig.rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ol>
                {rulesConfig.footerNote && (
                  <p className="reg-rules-footer">{rulesConfig.footerNote}</p>
                )}

                <div className="reg-signatures">
                  <div className="reg-sign-box">
                    <div className="reg-sign-line"></div>
                    <span>छात्र / साधक के हस्ताक्षर (Student Signature)</span>
                  </div>
                  <div className="reg-sign-box">
                    <div className="reg-sign-line"></div>
                    <span>अधिकृत हस्ताक्षर / केंद्र प्रभारी (Authorized Signatory)</span>
                  </div>
                </div>
              </div>

              {/* Actions Bar (hidden on print) */}
              <div className="reg-receipt-actions">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="reg-submit-btn"
                >
                  <i className="fa-solid fa-print"></i>
                  Print Registration Page
                </button>
                <button
                  type="button"
                  onClick={handleEnterUserEdit}
                  className="reg-btn-secondary"
                >
                  <i className="fa-solid fa-pen-to-square"></i>
                  Edit Few Details (Contact / Address / Photo)
                </button>
              </div>
            </div>
          ) : (
            /* REGISTRATION FORM (NEW SUBMISSION OR USER LIMITED EDIT MODE) */
            <form onSubmit={validateAndSubmit} className="reg-card">
              {error && (
                <div className="reg-error">
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{error}</span>
                </div>
              )}

              {isEditingSubmitted && (
                <div className="reg-edit-notice">
                  <i className="fa-solid fa-shield-halved"></i>
                  <div>
                    <strong>सीमित सुधार मोड (Limited User Edit Mode):</strong> आप केवल अपना{' '}
                    <strong>Phone Number, Parent&apos;s Number, Your E-mail, Address</strong> और{' '}
                    <strong>Student Photo</strong> बदल सकते हैं। लॉक की गई जानकारी केवल Admin बदल सकते हैं।
                  </div>
                </div>
              )}

              {/* Section 1: Account & Personal Identity */}
              <div className="reg-section">
                <h2 className="reg-section-title">
                  <span className="reg-section-num">1</span>
                  खाता एवं व्यक्तिगत विवरण (Account & Student Identity)
                </h2>

                <div className="reg-grid-2">
                  <div className="reg-field">
                    <label className="reg-label">
                      Email address (Login Account)
                      <span className="reg-locked-badge">Auto / Locked</span>
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-user-lock reg-field-icon"></i>
                      <input
                        type="email"
                        value={currentUser.email || formData.accountEmail}
                        disabled
                        className="reg-input reg-input--locked"
                      />
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      Date / दिनांक <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-calendar-day reg-field-icon"></i>
                      <input
                        type="date"
                        name="registrationDate"
                        value={formData.registrationDate}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="reg-grid-2" style={{ marginTop: '14px' }}>
                  <div className="reg-field">
                    <label className="reg-label">
                      Student&apos;s Full Name / छात्र का पूरा नाम <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-user reg-field-icon"></i>
                      <input
                        type="text"
                        name="studentFullName"
                        value={formData.studentFullName}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        placeholder="उदा. राजेश कुमार शर्मा"
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      Father&apos;s Name / पिता का नाम <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-user-tie reg-field-icon"></i>
                      <input
                        type="text"
                        name="fatherName"
                        value={formData.fatherName}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        placeholder="पिता का पूरा नाम"
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="reg-grid-2" style={{ marginTop: '14px' }}>
                  <div className="reg-field">
                    <label className="reg-label">
                      Mother&apos;s Name / माता का नाम <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-user reg-field-icon"></i>
                      <input
                        type="text"
                        name="motherName"
                        value={formData.motherName}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        placeholder="माता का पूरा नाम"
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      Date of Birth (DOB) / जन्म तारीख <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-cake-candles reg-field-icon"></i>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="reg-grid-2" style={{ marginTop: '14px' }}>
                  <div className="reg-field">
                    <label className="reg-label">
                      Aadhaar Number / आधार नंबर <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-id-card reg-field-icon"></i>
                      <input
                        type="text"
                        name="aadhaarNumber"
                        value={formData.aadhaarNumber}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        maxLength={14}
                        placeholder="12-digit Aadhaar Number"
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      PAN Number (If available) / पैन नंबर (यदि हो तो)
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-address-card reg-field-icon"></i>
                      <input
                        type="text"
                        name="panNumber"
                        value={formData.panNumber}
                        onChange={handleChange}
                        disabled={isLockedField}
                        maxLength={10}
                        placeholder="ABCDE1234F (Optional)"
                        className={`reg-input ${isLockedField ? 'reg-input--locked' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="reg-grid-2" style={{ marginTop: '14px' }}>
                  <div className="reg-field">
                    <label className="reg-label">
                      Gender / लिंग <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-venus-mars reg-field-icon"></i>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        className={`reg-select ${isLockedField ? 'reg-input--locked' : ''}`}
                      >
                        <option value="">-- लिंग चुनें (Select Gender) --</option>
                        <option value="Male / पुरुष">Male / पुरुष</option>
                        <option value="Female / महिला">Female / महिला</option>
                        <option value="Other / अन्य">Other / अन्य</option>
                      </select>
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      Course Selection / कोर्स चुनें <span className="reg-req">*</span>
                      {isLockedField && <span className="reg-locked-badge">Admin Only</span>}
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-book-open reg-field-icon"></i>
                      <select
                        name="courseSelection"
                        value={formData.courseSelection}
                        onChange={handleChange}
                        disabled={isLockedField}
                        required
                        className={`reg-select ${isLockedField ? 'reg-input--locked' : ''}`}
                      >
                        <option value="">-- कोर्स चुनें (Select Course) --</option>
                        {courseOptions.map((c, idx) => (
                          <option key={idx} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="__custom__">
                          अन्य / स्वयं कोर्स लिखें (Enter Custom Course)
                        </option>
                      </select>
                    </div>

                    {formData.courseSelection === '__custom__' && !isLockedField && (
                      <input
                        type="text"
                        name="customCourseName"
                        value={formData.customCourseName}
                        onChange={handleChange}
                        required
                        placeholder="कोर्स का नाम लिखें..."
                        className="reg-input reg-custom-course"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Address (User Editable even after submission) */}
              <div className="reg-section">
                <h2 className="reg-section-title">
                  <span className="reg-section-num">2</span>
                  संपर्क एवं पता (Contact & Address)
                  {isEditingSubmitted && <span className="reg-editable-badge">Editable</span>}
                </h2>

                <div className="reg-grid-2">
                  <div className="reg-field">
                    <label className="reg-label">
                      Phone Number / फोन नंबर <span className="reg-req">*</span>
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-phone reg-field-icon"></i>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        required
                        placeholder="10-digit student phone"
                        className="reg-input"
                      />
                    </div>
                  </div>

                  <div className="reg-field">
                    <label className="reg-label">
                      Parent&apos;s Number / घर का फोन नंबर <span className="reg-req">*</span>
                    </label>
                    <div className="reg-input-wrap">
                      <i className="fa-solid fa-house-chimney reg-field-icon"></i>
                      <input
                        type="tel"
                        name="parentPhoneNumber"
                        value={formData.parentPhoneNumber}
                        onChange={handleChange}
                        required
                        placeholder="10-digit home / parent phone"
                        className="reg-input"
                      />
                    </div>
                  </div>
                </div>

                <div className="reg-field" style={{ marginTop: '14px' }}>
                  <label className="reg-label">
                    Your E-mail / आपका ई-मेल <span className="reg-req">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <i className="fa-solid fa-envelope reg-field-icon"></i>
                    <input
                      type="email"
                      name="yourEmail"
                      value={formData.yourEmail}
                      onChange={handleChange}
                      required
                      placeholder="yourname@example.com"
                      className="reg-input"
                    />
                  </div>
                </div>

                <div className="reg-field" style={{ marginTop: '14px' }}>
                  <label className="reg-label">
                    Address / पूरा पता <span className="reg-req">*</span>
                  </label>
                  <textarea
                    name="address"
                    rows={3}
                    value={formData.address}
                    onChange={handleChange}
                    required
                    placeholder="ग्राम / मोहल्ला, पोस्ट, तहसील, जिला, राज्य, पिन कोड..."
                    className="reg-textarea"
                  />
                </div>
              </div>

              {/* Section 3: Student Photo (Select Photo OR Use Camera) */}
              <div className="reg-section">
                <h2 className="reg-section-title">
                  <span className="reg-section-num">3</span>
                  Upload Student Photo (100 KB - 1 MB) / छात्र की फोटो अपलोड करें
                  {isEditingSubmitted && <span className="reg-editable-badge">Editable</span>}
                </h2>

                <div className="reg-photo-box">
                  <div className="reg-photo-preview-col">
                    {formData.photoDataUrl ? (
                      <img
                        src={formData.photoDataUrl}
                        alt="Student Preview"
                        className="reg-photo-preview"
                      />
                    ) : (
                      <div className="reg-photo-placeholder">
                        <i className="fa-solid fa-user-tie"></i>
                        <span>Photo Preview</span>
                      </div>
                    )}
                  </div>

                  <div className="reg-photo-controls">
                    <p className="reg-photo-hint">
                      अपनी पासपोर्ट साइज स्पष्ट फोटो अपलोड करें (100 KB से 1 MB के बीच) अथवा नीचे{' '}
                      <strong>Use Camera</strong> बटन से तुरंत फोटो खींचें।
                    </p>

                    <div className="reg-photo-actions">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="reg-btn-secondary"
                      >
                        <i className="fa-solid fa-folder-open"></i>
                        Select Photo
                      </button>

                      {!cameraOpen ? (
                        <button
                          type="button"
                          onClick={handleStartCamera}
                          className="reg-btn-camera"
                        >
                          <i className="fa-solid fa-camera"></i>
                          Use Camera
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopCameraStream}
                          className="reg-btn-ghost"
                        >
                          <i className="fa-solid fa-xmark"></i>
                          Close Camera
                        </button>
                      )}
                    </div>

                    {photoInfoText && (
                      <div className="reg-photo-status">
                        <i className="fa-solid fa-check-circle"></i> {photoInfoText}
                      </div>
                    )}

                    {cameraError && (
                      <div className="reg-camera-error">{cameraError}</div>
                    )}

                    {cameraOpen && (
                      <div className="reg-camera-wrap">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="reg-camera-video"
                        />
                        <div className="reg-camera-bar">
                          <button
                            type="button"
                            onClick={handleCapturePhoto}
                            className="reg-submit-btn reg-capture-btn"
                          >
                            <i className="fa-solid fa-circle-dot"></i>
                            Capture Photo
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 4: Rules Preview & Consent */}
              {!isEditingSubmitted && (
                <div className="reg-section">
                  <h2 className="reg-section-title">
                    <span className="reg-section-num">4</span>
                    {rulesConfig.title}
                  </h2>

                  <div className="reg-rules-inline">
                    <ol className="reg-rules-list">
                      {rulesConfig.rules.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ol>
                  </div>

                  <label className="reg-consent-box" style={{ marginTop: '14px' }}>
                    <input
                      type="checkbox"
                      name="acceptedTerms"
                      checked={formData.acceptedTerms}
                      onChange={handleChange}
                    />
                    <span>{rulesConfig.footerNote}</span>
                  </label>
                </div>
              )}

              <div className="reg-actions">
                {isEditingSubmitted ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      setIsEditingSubmitted(false);
                      setError('');
                    }}
                    className="reg-btn-secondary"
                  >
                    Cancel Edit
                  </button>
                ) : (
                  <Link to="/" className="reg-cancel-link">
                    ← मुख्य पृष्ठ पर लौटें
                  </Link>
                )}

                <button type="submit" disabled={saving} className="reg-submit-btn">
                  <i className={`fa-solid ${saving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`}></i>
                  {saving
                    ? 'Saving to Firebase...'
                    : isEditingSubmitted
                    ? 'Save Updated Details'
                    : 'Submit Registration Form'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

function SummaryCell({ label, value, highlight = false }) {
  return (
    <div className={`reg-summary-item ${highlight ? 'reg-summary-item--highlight' : ''}`}>
      <div className="reg-summary-label">{label}</div>
      <div className="reg-summary-value">{value || '—'}</div>
    </div>
  );
}

export default RegistrationForm;
