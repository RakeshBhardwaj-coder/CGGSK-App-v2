import React, { useState, useEffect } from 'react';
import { db, auth } from '../../firebase.js';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

import Sidebar from './sidebar/sidebar'; 
import Navbar from './navbar/navbar';
import DashboardOverview from './dashboardOverview/dashboardOverview.jsx'; 
import AddCourses from './add-courses/addCourses.jsx';
import AddCategories from './Categories/addCategories.jsx';
import AdminPurchased from './add-purchased/addPurchased.jsx'; 
import Users from './users/users';
import EditableDashboard from './editPages/editableDashboard.jsx'; // 🌟 1. EditPages component import kiya gaya hai
import AdminRegistrations from './registrations/AdminRegistrations.jsx';
import AdminRules from './rules/AdminRules.jsx';
import AdminPosts from './posts/AdminPosts.jsx';

import './dashboard.css';

function Dashboard() {
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const [usersList, setUsersList] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            if (userData.role !== 'admin' && userData.isAdmin !== true) {
              navigate('/purchased', { replace: true });
              return;
            }
          } else {
            navigate('/purchased', { replace: true });
            return;
          }
          fetchAdminData();
        } catch (err) {
          console.error("Error verifying admin role:", err);
          navigate('/purchased', { replace: true });
        }
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const courseSnap = await getDocs(collection(db, 'courses'));
      
      const courseList = courseSnap.docs.map(docSnap => {
        const data = docSnap.data();
        let ytVideoId = data.youtubeVideoId || '';
        if (!ytVideoId && data.youtubeVideoUrl) {
          const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
          const match = data.youtubeVideoUrl.match(regExp);
          if (match && match[2].length === 11) ytVideoId = match[2];
        }
        const ytThumbnail = ytVideoId
          ? `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg`
          : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80';

        return { 
          id: docSnap.id, 
          ...data, 
          imageUrl: data.imageUrl || ytThumbnail, 
          features: Array.isArray(data.features) ? data.features : [], 
          visibility: data.visibility || 'public',
          purchased_content: data.purchased_content || '' 
        };
      });

      setCourses(courseList);

      const catSnap = await getDocs(collection(db, 'categories'));
      const catList = catSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCategories(catList);

      const userSnap = await getDocs(collection(db, 'users'));
      const userList = userSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsersList(userList);

      setLoading(false);
    } catch (err) {
      console.error('Error fetching admin data:', err);
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try { await signOut(auth); navigate('/login'); } catch (err) { console.error('Error signing out:', err); }
  };

  return (
    <div className="admin-app-container" style={{ display: 'flex', minHeight: '100vh', background: '#f8fafc' }}>
      <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} currentUser={currentUser} handleSignOut={handleSignOut} />

      <div style={{ flex: 1, marginLeft: window.innerWidth > 768 ? '260px' : '0', display: 'flex', flexDirection: 'column' }}>
        <Navbar activeSection={activeSection} setActiveSection={setActiveSection} setSidebarOpen={setSidebarOpen} currentUser={currentUser} handleSignOut={handleSignOut} loading={loading} />

        <main className="admin-main" style={{ padding: '30px', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#4f46e5', fontWeight: 'bold' }}>Verifying Admin Access...</div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <DashboardOverview 
                totalCategories={categories.length} 
                totalCourses={courses.length} freeCourses={courses.filter(c => !c.fee || Number(c.fee) === 0).length} paidCourses={courses.length - courses.filter(c => !c.fee || Number(c.fee) === 0).length} 
                totalUsers={usersList.length}
                setActiveTab={setActiveSection}
                />
              )}
              {activeSection === 'courses' && (
                <AddCourses 
                  courses={courses} 
                  categories={categories} 
                  fetchAdminData={fetchAdminData}
                />
              )}
              {activeSection === 'categories' && (
                <AddCategories />
              )}
              {activeSection === 'users' && <Users />}
              {activeSection === 'purchased' && <AdminPurchased />}
              {activeSection === 'posts' && <AdminPosts />}
              {activeSection === 'registrations' && <AdminRegistrations courses={courses} />}
              {activeSection === 'rules' && <AdminRules />}
              
              {/* 🌟 2. EditPages section yahan render kiya gaya hai */}
              {activeSection === 'editPages' && <EditableDashboard />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;