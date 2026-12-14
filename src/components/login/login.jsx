import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth, db } from '../../firebase.js';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  setPersistence, 
  browserLocalPersistence, 
  onAuthStateChanged,
  updateProfile // <--- Profile update karne ke liye import kiya gaya hai
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import './login.css';

function Login() {
  const [name, setName] = useState(''); // <--- Name ke liye naya state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false); 
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '';
  const redirectTarget = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/dashboard';

  const [unauthorizedHost, setUnauthorizedHost] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);

  const getFriendlyAuthError = (err) => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. If you do not have an account yet, click "Sign Up" below.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Please Sign In instead.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters long.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a few minutes and try again.';
      case 'auth/popup-closed-by-user':
        return 'Google Sign-In popup was closed before completing sign-in.';
      case 'auth/popup-blocked':
        return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
      case 'auth/unauthorized-domain':
        return `Google Sign-In requires "${window.location.hostname}" to be added under Firebase Console → Authentication → Settings → Authorized domains. You can also sign in with Email & Password below.`;
      default:
        return err?.message || 'Authentication failed. Please try again.';
    }
  };

  // 1. Agar user PEHLE SE logged in hai, toh dashboard par bhej do
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        navigate(redirectTarget, { replace: true });
      }
    });
    return () => unsubscribe();
  }, [navigate, redirectTarget]);

  // 2. Submit Handler (Login or Sign Up)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnauthorizedHost('');
    setLoading(true);

    const trimmedEmail = email.trim();

    try {
      await setPersistence(auth, browserLocalPersistence);

      if (isSignUp) {
        // --- SIGN UP LOGIC ---
        const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        const user = userCredential.user;

        // Firebase Auth profile mein display name update karein
        await updateProfile(user, {
          displayName: name.trim()
        });

        // Firestore mein name, email aur default role 'user' save karein
        await setDoc(doc(db, "users", user.uid), {
          name: name.trim(),
          email: user.email,
          role: "user",
          createdAt: new Date()
        });
      } else {
        // --- LOGIN LOGIC ---
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }

      navigate(redirectTarget, { replace: true });
    } catch (err) {
      console.warn("Auth Notice:", err?.code || err?.message);
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  // 3. Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setError('');
    setUnauthorizedHost('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Agar Google se pehli baar sign up ho raha hai, toh Google profile ka name save karein
        await setDoc(userDocRef, {
          name: user.displayName || 'Google User',
          email: user.email,
          role: "user",
          createdAt: new Date()
        });
      }

      navigate(redirectTarget, { replace: true });
    } catch (err) {
      console.warn("Google Sign-In Notice:", err?.code || err?.message);
      if (err?.code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(window.location.hostname);
      }
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        
        {/* Header Section */}
        <div className="login-header">
          <div className="login-logo-icon">
            <i className={`fa-solid ${isSignUp ? 'fa-user-plus' : 'fa-lock'}`}></i>
          </div>
          <h2>{isSignUp ? "Create Account" : "Welcome Back"}</h2>
          <p>{isSignUp ? "Sign up to get started" : "Please enter your details to sign in"}</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="login-error-alert" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{error}</span>
            </div>
            {unauthorizedHost && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(unauthorizedHost);
                  setCopiedHost(true);
                  setTimeout(() => setCopiedHost(false), 2000);
                }}
                style={{
                  fontSize: '12px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid currentColor',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {copiedHost ? 'Copied domain!' : `Copy domain: ${unauthorizedHost}`}
              </button>
            )}
          </div>
        )}

        {/* Form */}
        <form className="login-form" onSubmit={handleSubmit}>
          
          {/* Name Field (Sirf Sign Up ke waqt dikھےगा) */}
          {isSignUp && (
            <div className="input-group">
              <label>Full Name</label>
              <div className="input-field-wrapper">
                <i className="fa-solid fa-user field-icon"></i>
                <input 
                  type="text" 
                  required={isSignUp} 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="Enter your full name"
                />
              </div>
            </div>
          )}

          <div className="input-group">
            <label>Email Address</label>
            <div className="input-field-wrapper">
              <i className="fa-solid fa-envelope field-icon"></i>
              <input 
                type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Enter your email"
              />
            </div>
          </div>

          <div className="input-group">
            <div className="label-row">
              <label>Password</label>
            </div>
            <div className="input-field-wrapper">
              <i className="fa-solid fa-key field-icon"></i>
              <input 
                type="password" 
                required 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Enter your password"
              />
            </div>
          </div>

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <i className="fa-solid fa-spinner fa-spin"></i> Please wait...
              </span>
            ) : (
              isSignUp ? "Sign Up" : "Sign In"
            )}
          </button>
        </form>

        {/* Google Sign-In Button */}
        <div className="social-login-section" style={{ marginTop: '15px' }}>
          <button 
            type="button" 
            className="login-submit-btn google-btn" 
            onClick={handleGoogleSignIn} 
            disabled={loading}
            style={{ backgroundColor: '#db4437', color: '#fff' }}
          >
            <i className="fa-brands fa-google" style={{ marginRight: '8px' }}></i> 
            Continue with Google
          </button>
        </div>

        {/* Toggle between Login and Sign Up */}
        <div className="auth-toggle-text" style={{ textAlign: 'center', marginTop: '15px', fontSize: '14px' }}>
          {isSignUp ? (
            <p>Already have an account? <span onClick={() => { setIsSignUp(false); setError(''); }} style={{ color: '#007bff', cursor: 'pointer', fontWeight: 'bold' }}>Sign In</span></p>
          ) : (
            <p>Don't have an account? <span onClick={() => { setIsSignUp(true); setError(''); }} style={{ color: '#007bff', cursor: 'pointer', fontWeight: 'bold' }}>Sign Up</span></p>
          )}
        </div>

        {/* Footer / Back Button */}
        <div className="login-footer" style={{ marginTop: '10px' }}>
          <button className="back-home-btn" onClick={() => navigate('/')}>
            <i className="fa-solid fa-arrow-left"></i> Back to Home
          </button>
        </div>

      </div>
    </div>
  );
}

export default Login;