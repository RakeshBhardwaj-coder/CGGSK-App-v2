import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase.js';
import { collection, getDocs } from 'firebase/firestore';
import TotalPaymentDetails from '../../userpurchased/totalPaymentDetails.jsx';
import './dashboardOverview.css';

// Helper function to safely parse amounts
const parseAmount = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Helper function to strip HTML from descriptions
const stripHtml = (html) => {
  if (!html) return '';
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

function DashboardOverview({ setActiveTab }) {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    totalCourses: 0,
    freeCourses: 0,
    paidCourses: 0,
    totalCategories: 0,
    totalUsers: 0,
    totalPurchased: 0,
    totalRevenue: 0,
    totalCollected: 0,
    totalPending: 0
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch Users, Courses, and Root-level Purchases in parallel
        const [usersSnap, coursesSnap, purchasesSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'courses')),
          getDocs(collection(db, 'purchases'))
        ]);

        const userList = usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const courseMap = {};
        
        const courseList = coursesSnap.docs.map(doc => {
          const data = doc.data();
          const cleanDesc = stripHtml(data.description || '');
          let ytThumbnail = data.imageUrl || data.youtubeThumbnail || '';
          let ytVideoId = data.youtubeVideoId || '';

          if (!ytVideoId && data.youtubeVideoUrl) {
            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
            const match = data.youtubeVideoUrl.match(regExp);
            if (match && match[2].length === 11) {
              ytVideoId = match[2];
            }
          }

          if (!ytThumbnail && ytVideoId) {
            ytThumbnail = `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg`;
          }

          const formattedCourse = {
            id: doc.id,
            title: data.courseTitle || data.title || 'Untitled Course',
            categoryName: data.courseCategoryName || data.categoryName || 'General',
            fullDescription: cleanDesc,
            price: data.fee ? `₹${data.fee}` : (data.price || 'Free'),
            numericFee: parseAmount(data.fee || data.price || 0),
            imageUrl: ytThumbnail || '',
            ...data
          };

          courseMap[doc.id] = formattedCourse;
          return formattedCourse;
        });

        setCourses(courseList);

        // Course metrics
        const totalCourses = courseList.length;
        const freeCourses = courseList.filter(c => !c.fee || parseAmount(c.fee) === 0).length;
        const paidCourses = totalCourses - freeCourses;
        const totalCategories = new Set(courseList.map(c => c.courseCategoryName || c.categoryName || 'General')).size;
        const totalUsers = userList.length;

        // Purchases & Financial Calculations from 'purchases' collection
        let totalPurchased = 0;
        let totalRevenue = 0;
        let totalCollected = 0;

        purchasesSnap.docs.forEach(pDoc => {
          const pData = pDoc.data();
          totalPurchased += 1;

          const courseId = pData.courseId;
          const courseObj = courseMap[courseId] || {};

          const rawFee = pData.totalFee !== undefined ? pData.totalFee : (pData.fee || courseObj.numericFee || 0);
          const fee = parseAmount(rawFee);
          const paid = parseAmount(pData.paidAmount !== undefined ? pData.paidAmount : (pData.status === 'approved' || pData.status === 'paid' ? fee : 0));

          totalRevenue += fee;
          totalCollected += paid;
        });

        const totalPending = Math.max(0, totalRevenue - totalCollected);

        setStats({
          totalCourses,
          freeCourses,
          paidCourses,
          totalCategories,
          totalUsers,
          totalPurchased,
          totalRevenue,
          totalCollected,
          totalPending
        });

        setLoading(false);
      } catch (err) {
        console.error("Dashboard overview fetch error:", err);
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString('en-IN');
  };

  return (
    <section className="admin-section active">
      {/* Welcome Banner */}
      <div className="admin-welcome">
        <div>
          <h2>नमस्ते, आपका स्वागत है 🙏</h2>
          <p>Manage your content, account settlements, and monitor your website from one place.</p>
        </div>
        <div className="admin-date-chip">
          <i className="fa-regular fa-calendar"></i> {new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* TOP SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '25px' }}>
        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('purchased')} style={{ borderLeft: '4px solid #4f46e5' }}>
          <div className="admin-stat-top">
            Total Enrolled Records 
            <span className="admin-stat-icon ic-purple"><i className="fa-solid fa-receipt"></i></span>
          </div>
          <div className="admin-stat-value" style={{ color: '#4f46e5' }}>
            {loading ? '...' : stats.totalPurchased}
          </div>
          <div className="admin-stat-foot">Purchases & enrollments</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('purchased')} style={{ borderLeft: '4px solid #6366f1' }}>
          <div className="admin-stat-top">
            Total Course Value 
            <span className="admin-stat-icon ic-purple"><i className="fa-solid fa-vault"></i></span>
          </div>
          <div className="admin-stat-value">
            {loading ? '...' : `₹${formatCurrency(stats.totalRevenue)}`}
          </div>
          <div className="admin-stat-foot">Enrolled course gross fee</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('purchased')} style={{ borderLeft: '4px solid #10b981' }}>
          <div className="admin-stat-top">
            Total Collected (Paid) 
            <span className="admin-stat-icon ic-green"><i className="fa-solid fa-indian-rupee-sign"></i></span>
          </div>
          <div className="admin-stat-value" style={{ color: '#10b981' }}>
            {loading ? '...' : `₹${formatCurrency(stats.totalCollected)}`}
          </div>
          <div className="admin-stat-foot">Total amount received</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('purchased')} style={{ borderLeft: '4px solid #ef4444' }}>
          <div className="admin-stat-top">
            Total Pending Dues 
            <span className="admin-stat-icon ic-orange"><i className="fa-solid fa-clock-rotate-left"></i></span>
          </div>
          <div className="admin-stat-value" style={{ color: stats.totalPending > 0 ? '#ef4444' : '#10b981' }}>
            {loading ? '...' : `₹${formatCurrency(stats.totalPending)}`}
          </div>
          <div className="admin-stat-foot">Remaining unpaid balance</div>
        </article>
      </div>

      {/* Standard Platform Stats Grid */}
      <div className="admin-stats-grid" style={{ marginBottom: '35px' }}>
        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('users')}>
          <div className="admin-stat-top">Total Users <span className="admin-stat-icon ic-green"><i className="fa-solid fa-users"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.totalUsers}</div>
          <div className="admin-stat-foot">Registered users count</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('categories')}>
          <div className="admin-stat-top">Categories <span className="admin-stat-icon ic-pink"><i className="fa-solid fa-layer-group"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.totalCategories}</div>
          <div className="admin-stat-foot">Main category records</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('courses')}>
          <div className="admin-stat-top">Total Courses <span className="admin-stat-icon ic-purple"><i className="fa-solid fa-book-open"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.totalCourses}</div>
          <div className="admin-stat-foot">Firestore course records</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('courses')}>
          <div className="admin-stat-top">Free Content <span className="admin-stat-icon ic-blue"><i className="fa-solid fa-gift"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.freeCourses}</div>
          <div className="admin-stat-foot">Free items count</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('courses')}>
          <div className="admin-stat-top">Paid Sadhna <span className="admin-stat-icon ic-cyan"><i className="fa-solid fa-graduation-cap"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.paidCourses}</div>
          <div className="admin-stat-foot">Paid course records</div>
        </article>

        <article className="admin-card admin-stat clickable-card" onClick={() => setActiveTab && setActiveTab('purchased')}>
          <div className="admin-stat-top">Purchased Orders <span className="admin-stat-icon ic-orange"><i className="fa-solid fa-receipt"></i></span></div>
          <div className="admin-stat-value">{loading ? '...' : stats.totalPurchased}</div>
          <div className="admin-stat-foot">Purchases & settlements</div>
        </article>
      </div>

   

      {/* RECENT COURSES SECTION USING TOTAL PAYMENT DETAILS */}
      <div style={{ marginTop: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ color: '#1e293b', fontSize: '20px' }}>Recent Courses Overview</h3>
          <button 
            onClick={() => setActiveTab && setActiveTab('courses')} 
            style={{ background: 'none', border: 'none', color: '#4f46e5', fontWeight: 'bold', cursor: 'pointer' }}
          >
            View All →
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#64748b' }}>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p style={{ color: '#64748b' }}>No courses found.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {courses.slice(0, 4).map((course) => (
              <TotalPaymentDetails
                key={course.id}
                course={course}
                badgeText={course.price || 'Free'}
                badgeBg="#e0e7ff"
                badgeColor="#4f46e5"
                buttonText="View Course Details 🔍"
                buttonBg="#4f46e5"
                onActionClick={() => setActiveTab && setActiveTab('courses')}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default DashboardOverview;