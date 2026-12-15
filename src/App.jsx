import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/navbar/navbar.jsx';
import Home from './components/home/home.jsx';
import Process from './components/process/process.jsx';
import Information from './components/info/info.jsx';
import AboutUs from './components/aboutus/aboutus.jsx';
import Sadhna from './components/sadhna/sadhna.jsx';
import Footer from './components/footer/footer.jsx';
import Login from './components/login/login.jsx';
import Dashboard from './components/admin/dashboard.jsx';
import Purchased from './components/userpurchased/purchased.jsx';
import Ads from './components/ads/ads.jsx'; // 🌟 Ads component import kiya gaya hai
import Posts from './components/posts/posts.jsx';
import RegistrationForm from './components/registration/RegistrationForm.jsx';

function scrollToTargetSection(sectionId) {
  if (!sectionId || sectionId === 'home') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  }

  const section = document.getElementById(sectionId);
  if (!section) return false;

  const nav = document.querySelector('.navbar');
  const navHeight = nav ? nav.offsetHeight : 80;
  const targetTop = section.getBoundingClientRect().top + window.scrollY - navHeight;

  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: 'smooth',
  });
  return true;
}

// Main Website Layout Component
function MainLayout() {
  const [isDetailActive, setIsDetailActive] = useState(false);
  const [currentView, setCurrentView] = useState('home');
  const [pendingScroll, setPendingScroll] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavigation = useCallback((view, sectionId = null) => {
    const targetView = view || 'home';
    const targetSection = sectionId || (targetView === 'sadhna' ? 'sadhna' : 'home');
    const wasDetailActive = isDetailActive;
    const isSameLayout = currentView === targetView && !wasDetailActive;

    if (wasDetailActive) {
      setIsDetailActive(false);
      setResetSignal((prev) => prev + 1);
    }

    if (currentView !== targetView) {
      setCurrentView(targetView);
    }

    if (isSameLayout) {
      scrollToTargetSection(targetSection);
    } else {
      setPendingScroll({ id: targetSection, key: Date.now() });
    }
  }, [currentView, isDetailActive]);

  useEffect(() => {
    if (location.state && (location.state.view || location.state.scrollTo)) {
      const { view, scrollTo } = location.state;
      handleNavigation(view || 'home', scrollTo || 'home');
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, handleNavigation, navigate]);

  useEffect(() => {
    if (!pendingScroll) return;

    let rafId1 = 0;
    let rafId2 = 0;

    rafId1 = requestAnimationFrame(() => {
      rafId2 = requestAnimationFrame(() => {
        scrollToTargetSection(pendingScroll.id);
        setPendingScroll(null);
      });
    });

    return () => {
      cancelAnimationFrame(rafId1);
      cancelAnimationFrame(rafId2);
    };
  }, [pendingScroll, currentView, isDetailActive]);

  return (
    <div>
      <Navbar onNavigate={handleNavigation} />

      <main>
        {/* Agar view 'home' hai ya navbar se koi aur section select hua hai */}
        {!isDetailActive && currentView === 'home' && (
          <>
            <Home hasAd={false} adContent={<Ads type="horizontal" />} />
            <Posts />
            <Process />
            <Information />
            <AboutUs />
          </>
        )}

        {/* Agar user ne 'Process' tab click kiya ho */}
        {!isDetailActive && currentView === 'process' && <Process />}

        {/* Agar user ne 'Info' tab click kiya ho */}
        {!isDetailActive && currentView === 'info' && <Information />}

        {/* Agar user ne 'About Us' tab click kiya ho */}
        {!isDetailActive && currentView === 'about' && <AboutUs />}

        {/* Dynamic Sadhna Component */}
        <Sadhna 
          onDetailToggle={setIsDetailActive} 
          isForcedOpen={currentView === 'sadhna'} 
          resetSignal={resetSignal}
        />
      </main>

      {!isDetailActive && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main Website Route (Home & Sadhna) */}
        <Route path="/" element={<MainLayout />} />
        
        {/* Login Page Route */}
        <Route path="/login" element={<Login />} />

        {/* Admin Dashboard Route */}
        <Route path="/dashboard" element={<Dashboard />} /> 

        {/* Purchased Page Separate Route */}
        <Route path="/purchased" element={<Purchased name="User" />} />

        {/* Demo Registration Form Route */}
        <Route path="/registration" element={<RegistrationForm />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;