import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../src/firebase.js';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import SadhnaFullDetails from '../sadhna/sadhna-full-details.jsx';
import TotalPaymentDetails from './totalPaymentDetails.jsx';
import './purchased.css'; 

const stripHtml = (html) => {
  if (!html) return '';
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

function Purchased({ name = "Guest" }) {
  const [purchasedCourses, setPurchasedCourses] = useState([]);
  const [favoritesList, setFavoritesList] = useState([]);
  const [pendingPurchases, setPendingPurchases] = useState([]);
  const [activeTab, setActiveTab] = useState('purchased');
  const [selectedCourse, setSelectedCourse] = useState(null); 
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout karne mein kuch samasya aayi. Kripya dobara koshish karein.");
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const currentUser = auth.currentUser;

        if (!currentUser) {
          navigate('/login');
          return;
        }

        let purchasedArr = [];
        let favoritesArr = [];
        let pendingArr = [];

        const purchasesRef = collection(db, 'purchases');
        const qPurchases = query(purchasesRef, where('userId', '==', currentUser.uid));
        const purchasesSnapshot = await getDocs(qPurchases);

        for (const pDoc of purchasesSnapshot.docs) {
          const pData = pDoc.data();
          const courseId = pData.courseId;

          let courseDetails = {};
          if (courseId) {
            const courseRef = doc(db, 'courses', courseId);
            const courseSnap = await getDoc(courseRef);
            if (courseSnap.exists()) {
              courseDetails = courseSnap.data();
            }
          }

          const formattedItem = formatCourseData(pDoc.id, { ...courseDetails, ...pData });
          const status = (pData.status || '').toLowerCase();

          if (status.includes('approved') || status.includes('completed') || status.includes('paid')) {
            purchasedArr.push(formattedItem);
          } else {
            pendingArr.push(formattedItem);
          }
        }

        const favoritesRef = collection(db, 'favorites');
        const qFav = query(favoritesRef, where('userId', '==', currentUser.uid));
        const favSnapshot = await getDocs(qFav);

        for (const favDoc of favSnapshot.docs) {
          const favData = favDoc.data();
          const courseId = favData.courseId;

          let courseDetails = {};
          if (courseId) {
            const courseRef = doc(db, 'courses', courseId);
            const courseSnap = await getDoc(courseRef);
            if (courseSnap.exists()) {
              courseDetails = courseSnap.data();
            }
          }

          const formattedItem = formatCourseData(courseId || favDoc.id, { ...courseDetails, ...favData });
          favoritesArr.push(formattedItem);
        }

        setPurchasedCourses(purchasedArr);
        setFavoritesList(favoritesArr);
        setPendingPurchases(pendingArr);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  const formatCourseData = (id, data) => {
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

    let rawPrice = 0;
    const priceStr = String(data.price || data.fee || '0');
    const extractedNum = priceStr.replace(/[^0-9]/g, '');
    if (extractedNum) rawPrice = parseInt(extractedNum, 10);

    return {
      id: data.courseId || id,
      courseId: data.courseId || id,
      title: data.courseTitle || data.title || 'Untitled Course',
      categoryName: data.categoryName || data.courseCategoryName || 'General',
      subCategory: data.subCategory || 'Module',
      fullDescription: cleanDesc,
      rawDescription: data.description || '', 
      purchasedContent: data.purchasedContent || data.purchased_content || '',
      features: data.features || [], 
      price: data.price || (data.fee ? `₹${data.fee}` : 'Free'),
      numericPrice: rawPrice,
      imageUrl: ytThumbnail || '',
      youtubeVideoId: ytVideoId,
      status: data.status || 'active'
    };
  };

  // Stats Calculations
  const allEnrolledItems = [...purchasedCourses, ...pendingPurchases];
  const totalEnrolledRecords = allEnrolledItems.length;
  const totalCourseValue = allEnrolledItems.reduce((acc, item) => acc + (item.numericPrice || 0), 0);
  const totalCollected = purchasedCourses.reduce((acc, item) => acc + (item.numericPrice || 0), 0);
  const totalPendingDues = pendingPurchases.reduce((acc, item) => acc + (item.numericPrice || 0), 0);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px', color: '#4f46e5', fontWeight: 'bold', minHeight: '60vh' }}>
        Data load ho raha hain...
      </div>
    );
  }

  return (
    <div>
      <section id="purchased" className="purchased-section" style={{ padding: '40px 20px', minHeight: '70vh', background: '#f8fafc' }}>
        <div className="purchased-wrapper" style={{ maxWidth: '1100px', margin: '0 auto' }}>
          
          {!selectedCourse && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
                <div>
                  <h2 style={{ color: '#1e293b', fontSize: '24px' }}>My Dashboard ({name})</h2>
                  <p style={{ color: '#64748b', fontSize: '14px' }}>Aapke purchased courses, favorites aur pending purchases yahan uplabdh hain.</p>
                </div>
                
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button onClick={() => navigate('/registration')} style={{ padding: '8px 16px', background: '#0891b2', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                    📝 Registration Form / Print
                  </button>
                  <button onClick={() => navigate('/')} style={{ padding: '8px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                    ← Back to Home
                  </button>
                  <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                    Logout 🚪
                  </button>
                </div>
              </div>

              {/* STATS CARDS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <p style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Total Enrolled Records</p>
                  <h3 style={{ fontSize: '28px', color: '#4f46e5', fontWeight: 'bold' }}>{totalEnrolledRecords}</h3>
                </div>
                <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <p style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Total Course Value</p>
                  <h3 style={{ fontSize: '28px', color: '#1e293b', fontWeight: 'bold' }}>₹{totalCourseValue}</h3>
                </div>
                <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <p style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Total Collected (Paid)</p>
                  <h3 style={{ fontSize: '28px', color: '#166534', fontWeight: 'bold' }}>₹{totalCollected}</h3>
                </div>
                <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <p style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Total Pending Dues</p>
                  <h3 style={{ fontSize: '28px', color: '#b91c1c', fontWeight: 'bold' }}>₹{totalPendingDues}</h3>
                </div>
              </div>

              {/* TABS */}
              <div style={{ display: 'flex', gap: '15px', marginBottom: '25px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' }}>
                <button onClick={() => setActiveTab('purchased')} style={{ padding: '10px 20px', background: activeTab === 'purchased' ? '#4f46e5' : '#e2e8f0', color: activeTab === 'purchased' ? '#fff' : '#475569', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                  🔓 Purchased ({purchasedCourses.length})
                </button>
                <button onClick={() => setActiveTab('favorites')} style={{ padding: '10px 20px', background: activeTab === 'favorites' ? '#ec4899' : '#e2e8f0', color: activeTab === 'favorites' ? '#fff' : '#475569', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                  ❤️ Favorites ({favoritesList.length})
                </button>
                <button onClick={() => setActiveTab('pending')} style={{ padding: '10px 20px', background: activeTab === 'pending' ? '#f59e0b' : '#e2e8f0', color: activeTab === 'pending' ? '#fff' : '#475569', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                  ⏳ Pending Purchases ({pendingPurchases.length})
                </button>
              </div>
            </>
          )}

          {selectedCourse ? (
            <SadhnaFullDetails
              currentActiveCourse={selectedCourse}
              selectedCategory={{ name: selectedCourse?.categoryName || 'General' }}
              selectedSubCategoryName={selectedCourse?.subCategory || 'Module'}
              goToCoursesListView={() => setSelectedCourse(null)}
              goToSubcategoriesView={() => setSelectedCourse(null)}
              handleCourseLike={() => alert("Liked!")}
              likesCount={0}
              commentText=""
              setCommentText={() => {}}
              handlePostComment={(e) => { e.preventDefault(); alert("Comment posted!"); }}
              isSubmitting={false}
            />
          ) : (
            <div>
              {activeTab === 'purchased' && (
                purchasedCourses.length === 0 ? (
                  <div style={{ textAlign: 'center', background: '#fff', padding: '50px 20px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <p style={{ color: '#64748b', marginBottom: '15px', fontSize: '16px' }}>Aapne abhi tak koi purchased course nahi kharida hai.</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {purchasedCourses.map((course) => (
                      <TotalPaymentDetails
                        key={course.id}
                        course={course}
                        badgeText="Unlocked 🔓"
                        badgeBg="#dcfce7"
                        badgeColor="#166534"
                        buttonText="Read Full Details & Watch 📖"
                        buttonBg="#10b981"
                        onActionClick={() => setSelectedCourse(course)}
                      />
                    ))}
                  </div>
                )
              )}

              {activeTab === 'favorites' && (
                favoritesList.length === 0 ? (
                  <div style={{ textAlign: 'center', background: '#fff', padding: '50px 20px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <p style={{ color: '#64748b', marginBottom: '15px', fontSize: '16px' }}>Aapka koi bhi favorite course nahi hai.</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {favoritesList.map((course) => (
                      <TotalPaymentDetails
                        key={course.id}
                        course={course}
                        badgeText="Favorite ❤️"
                        badgeBg="#fce7f3"
                        badgeColor="#ec4899"
                        buttonText="View Full Details 🔍"
                        buttonBg="#ec4899"
                        onActionClick={() => setSelectedCourse(course)}
                      />
                    ))}
                  </div>
                )
              )}

              {activeTab === 'pending' && (
                pendingPurchases.length === 0 ? (
                  <div style={{ textAlign: 'center', background: '#fff', padding: '50px 20px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <p style={{ color: '#64748b', marginBottom: '15px', fontSize: '16px' }}>Aapka koi bhi pending purchase ya ticket nahi hai.</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {pendingPurchases.map((course) => (
                      <TotalPaymentDetails
                        key={course.id}
                        course={course}
                        badgeText="Pending ⏳"
                        badgeBg="#fef3c7"
                        badgeColor="#b45309"
                        buttonText="View Pending Details 🔍"
                        buttonBg="#f59e0b"
                        onActionClick={() => setSelectedCourse(course)}
                      />
                    ))}
                  </div>
                )
              )}
            </div>
          )}

        </div>
      </section>
    </div>
  );
}

export default Purchased;