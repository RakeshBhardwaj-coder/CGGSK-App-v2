import React, { useState, useRef, useEffect } from 'react';

import { Link, useNavigate, useLocation } from 'react-router-dom';

import { auth, db } from '../../firebase.js';

import { onAuthStateChanged } from 'firebase/auth';

import { doc, getDoc } from 'firebase/firestore';

import './navbar.css';



function Navbar({ onNavigate }) {

    const [isOpen, setIsOpen] = useState(false);

    const [activeLink, setActiveLink] = useState('Home');

    const [currentUser, setCurrentUser] = useState(null);

    const [isAdmin, setIsAdmin] = useState(false);

    const [loadingAuth, setLoadingAuth] = useState(true);



    const navRef = useRef(null);

    const navigate = useNavigate();

    const location = useLocation();



    // Firebase Auth State Listener

    useEffect(() => {

        const unsubscribe = onAuthStateChanged(auth, async (user) => {

            if (user) {

                setCurrentUser(user);

                try {

                    const userDocRef = doc(db, 'users', user.uid);

                    const userDocSnap = await getDoc(userDocRef);

                    if (userDocSnap.exists()) {

                        const userData = userDocSnap.data();

                        if (userData.role === 'admin' || userData.isAdmin === true) {

                            setIsAdmin(true);

                        } else {

                            setIsAdmin(false);

                        }

                    } else {

                        setIsAdmin(false);

                    }

                } catch (err) {

                    console.error("Error fetching user role:", err);

                    setIsAdmin(false);

                }

            } else {

                setCurrentUser(null);

                setIsAdmin(false);

            }

            setLoadingAuth(false);

        });



        return () => unsubscribe();

    }, []);



    useEffect(() => {

        const handleClickOutside = (event) => {

            if (navRef.current && !navRef.current.contains(event.target)) {

                setIsOpen(false);

            }

        };



        document.addEventListener('mousedown', handleClickOutside);

        return () => {

            document.removeEventListener('mousedown', handleClickOutside);

        };

    }, []);



    const handleNavClick = (link) => {

        setActiveLink(link);

        setIsOpen(false);



        let sectionId = link.toLowerCase();

        if (link === 'Posts') sectionId = 'posts';

        if (link === 'AboutUs') sectionId = 'aboutus';

        if (link === 'Information') sectionId = 'information';

        const view = link === 'Sadhna' ? 'sadhna' : 'home';

        if (location.pathname !== '/') {
            navigate('/', { state: { view, scrollTo: sectionId } });
            return;
        }

        if (onNavigate) {
            onNavigate(view, sectionId);
        }

    };



    const handleLogin = (e) => {

        e.preventDefault();

        setIsOpen(false);

        navigate('/login');

    };



    // 🌟 ROLE BASED NAVIGATION HANDLER

    const handleUserClick = (e) => {

        e.preventDefault();

        setIsOpen(false);

        if (isAdmin) {

            navigate('/dashboard'); // Admin Panel

        } else {

            navigate('/purchased'); // Purchased Panel for Normal Users

        }

    };



    return (

        <nav className="navbar" ref={navRef}>

            {/* Top Linear Loading Bar */}

            {loadingAuth && (

                <div style={{

                    position: 'absolute',

                    top: 0,

                    left: 0,

                    width: '100%',

                    height: '3px',

                    background: '#e2e8f0',

                    overflow: 'hidden',

                    zIndex: 1000

                }}>

                    <div style={{

                        width: '50%',

                        height: '100%',

                        background: '#4f46e5',

                        animation: 'indeterminateBar 1.2s infinite linear',

                        position: 'absolute'

                    }}></div>

                </div>

            )}



            {/* Brand Logo & Title */}

            <div className="nav-brand" onClick={() => handleNavClick('Home')}>

                <div className="brand-logo"><img src="/logo.png" alt="Logo" /></div>

                <div className="brand-text">

                    <span className="brand-title">छत्तीसगढ़ ग्रामीण साधना केंद्र</span>

                    <span className="brand-subtitle">तंत्र, मंत्र, साधना सिद्धि और आध्यात्मिक मार्गदर्शन का प्राचीन केंद्र।</span>

                </div>

            </div>



            {/* Mobile Menu Toggle Icon */}

            <button

                className="menu-icon"

                type="button"

                aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}

                aria-expanded={isOpen}

                aria-controls="primary-navigation"

                onClick={() => setIsOpen(!isOpen)}

            >

                {isOpen ? '✕' : '☰'}

            </button>



            {/* Navigation Links */}

            <ul id="primary-navigation" className={`nav-links ${isOpen ? 'active' : ''}`}>

               

                {/* 1. Mobile View mein User Info / Login */}

                <li className="mobile-login-container">

                    {loadingAuth ? (

                        <div style={{ padding: '10px', color: '#64748b', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>

                            <div className="spinner-mini" style={{ width: '14px', height: '14px', border: '2px solid #cbd5e1', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>

                            <span>Checking session...</span>

                        </div>

                    ) : currentUser ? (

                        <div className="mobile-user-badge" onClick={handleUserClick} style={{ padding: '10px', cursor: 'pointer', background: '#f1f5f9', borderRadius: '8px' }}>

                            <div style={{ fontWeight: '600', color: '#1e293b', fontSize: '14px' }}>

                                👤 {currentUser.displayName || currentUser.email.split('@')[0]}

                            </div>

                            <div style={{ fontSize: '11px', color: '#64748b' }}>

                                {currentUser.email} {isAdmin ? ' (Admin)' : ' (User)'}

                            </div>

                        </div>

                    ) : (

                        <button className="mobile-admin-login-btn" onClick={handleLogin}>

                            <span>➔</span> Login

                        </button>

                    )}

                </li>



                {/* 2. My Purchases Route Link (Updated) */}

                <li className="purchased-item">

                    <a

                        href="/purchased"

                        className={activeLink === 'Purchased' ? 'active-link' : ''}

                        onClick={(e) => {

                            e.preventDefault();

                            setActiveLink('Purchased');

                            setIsOpen(false);

                            navigate('/purchased');

                        }}

                    >

                        <span className="premium-icon">💎</span>

                        <span className="premium-text">My Purchases</span>

                    </a>

                </li>



                {/* 3. Home Link */}

                <li className="home-item">

                    <a

                        href="#home"

                        className={activeLink === 'Home' ? 'active-link' : ''}

                        onClick={(e) => { e.preventDefault(); handleNavClick('Home'); }}

                    >

                        <span className="nav-icon">✨</span> Home

                    </a>

                </li>



                {/* 3b. Posts Link (right after Home) */}

                <li className="posts-item">

                    <a

                        href="#posts"

                        className={activeLink === 'Posts' ? 'active-link' : ''}

                        onClick={(e) => { e.preventDefault(); handleNavClick('Posts'); }}

                    >

                        <span className="nav-icon">📢</span> Posts

                    </a>

                </li>



                {/* 4. Process Link */}

                <li className="process-item">

                    <a

                        href="#process"

                        className={activeLink === 'Process' ? 'active-link' : ''}

                        onClick={(e) => { e.preventDefault(); handleNavClick('Process'); }}

                    >

                        <span className="nav-icon">📊</span> Process

                    </a>

                </li>



                {/* 5. Info Link */}

                <li className="info-item">

                    <a

                        href="#information"

                        className={activeLink === 'Information' ? 'active-link' : ''}

                        onClick={(e) => { e.preventDefault(); handleNavClick('Information'); }}

                    >

                        <span className="nav-icon">ℹ️</span> Info

                    </a>

                </li>



                {/* 6. About Us Link */}

                <li className="about-item">

                    <a

                        href="#aboutus"

                        className={activeLink === 'AboutUs' ? 'active-link' : ''}

                        onClick={(e) => { e.preventDefault(); handleNavClick('AboutUs'); }}

                    >

                        <span className="nav-icon">ℹ️</span> About Us

                    </a>

                </li>



                {/* 7. Sadhna Link */}

                <li className="sadhna-item">

                    <a

                        href="#sadhna"

                        className={activeLink === 'Sadhna' ? 'active-link' : ''}

                        onClick={(e) => {

                            e.preventDefault();

                            handleNavClick('Sadhna');

                        }}

                    >

                        <span className="nav-icon">🎁</span> Sadhna

                    </a>

                </li>

            </ul>



            {/* Desktop Right Side Login / User Info */}

            <div className="nav-right">

                {loadingAuth ? (

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>

                        <div style={{ width: '14px', height: '14px', border: '2px solid #cbd5e1', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>

                        <span style={{ fontSize: '12px', color: '#64748b' }}>Loading...</span>

                    </div>

                ) : currentUser ? (

                    <div

                        className="user-profile-badge"

                        onClick={handleUserClick}

                        title={isAdmin ? "Go to Admin Panel" : "Go to Purchased Sadhna"}

                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', cursor: 'pointer', padding: '4px 10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px' }}

                    >

                        <span style={{ fontWeight: '600', fontSize: '13px', color: '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>

                            <i className="fa-solid fa-user-check" style={{ color: '#4f46e5' }}></i>

                            {currentUser.displayName || currentUser.email.split('@')[0]}

                        </span>

                        <span style={{ fontSize: '11px', color: '#64748b' }}>

                            {currentUser.email} {isAdmin ? ' 🛡️ Admin' : ''}

                        </span>

                    </div>

                ) : (

                    <button className="login-btn" onClick={handleLogin}>

                        <span>➔</span> Login

                    </button>

                )}

            </div>



            {/* CSS Animation Keyframes */}

            <style>{`

                @keyframes indeterminateBar {

                    0% { left: -50%; }

                    50% { left: 25%; width: 50%; }

                    100% { left: 100%; width: 20%; }

                }

                @keyframes spin {

                    0% { transform: rotate(0deg); }

                    100% { transform: rotate(360deg); }

                }

            `}</style>

        </nav>

    );

}



Navbar.defaultProps = {

    onNavigate: () => {}

};



export default Navbar;