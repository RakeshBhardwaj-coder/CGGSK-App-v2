import React, { useState, useEffect } from 'react';
import SadhnaFullDetails from './sadhna-full-details.jsx';
import { db } from '../../../src/firebase.js';
import { collection, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import './sadhna.css';

const colorBgClasses = [
  { img: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80' },
  { img: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80' },
  { img: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=600&q=80' },
  { img: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80' },
  { img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80' }
];

const stripHtml = (html) => {
  if (!html) return '';
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

const maskPhoneNumber = (phone) => {
  if (!phone || phone.length < 4) return '******';
  return '******' + phone.slice(-4);
};

function Sadhna({ onDetailToggle, resetSignal = 0 }) {
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubCategoryName, setSelectedSubCategoryName] = useState(null);
  const [activeTab, setActiveTab] = useState('subcategories'); // 'subcategories' | 'courses' | 'detail'
  const [currentActiveCourse, setCurrentActiveCourse] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // 🌟 ADVANCED PRICE FILTER STATES
  const [priceTypeFilter, setPriceTypeFilter] = useState('all'); // 'all' | 'free' | 'paid'
  const [maxPriceLimit, setMaxPriceLimit] = useState(100000); // Default high limit for slider
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'low-high' | 'high-low'

  const [expandedCards, setExpandedCards] = useState({});

  // Course Stats (Live Sync from Firebase)
  const [likesCount, setLikesCount] = useState(0);
  const [likedNumbers, setLikedNumbers] = useState([]);
  const [comments, setComments] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Main Action Form
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Comment State
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState('');

  // Reply Form State
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyName, setReplyName] = useState('');
  const [replyPhone, setReplyPhone] = useState('');
  const [replyText, setReplyText] = useState('');

  // Initial Fetch Categories & Courses
  const fetchCoursesAndCategories = async () => {
    try {
      setLoading(true);

      const catSnapshot = await getDocs(collection(db, 'categories'));
      const catList = catSnapshot.docs.map((doc) => ({
        docId: doc.id,
        ...doc.data(),
      }));
      setCategories(catList);

      if (catList.length > 0 && !selectedCategory) {
        setSelectedCategory(catList[0]);
      }

      const courseSnapshot = await getDocs(collection(db, 'courses'));
      const courseList = courseSnapshot.docs.map((doc, idx) => {
        const data = doc.data();
        const cleanDesc = stripHtml(data.description || '');
        const firstLine = cleanDesc.split(/[.!?\n]/)[0] || cleanDesc;

        let ytThumbnail = data.youtubeThumbnail || '';
        let ytVideoId = data.youtubeVideoId || '';

        if (!ytVideoId && data.youtubeVideoUrl) {
          const regExp = /(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*)/;
          const match = data.youtubeVideoUrl.match(regExp);
          if (match && match[2].length === 11) {
            ytVideoId = match[2];
          }
        }

        if (!ytThumbnail && ytVideoId) {
          ytThumbnail = `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg`;
        }

        // 🌟 Exact Fee extraction from Firebase data
        const feeValue = Number(data.fee) || 0;
        const isFree = !data.fee || feeValue === 0 || String(data.fee).trim().toLowerCase() === 'free';

        return {
          id: doc.id,
          categoryName: data.courseCategoryName || data.categoryName || '',
          subCategory: data.subCategory || '',
          title: data.title || '',
          fullDescription: cleanDesc,
          shortDescription: firstLine,
          rawDescription: data.description || '',
          purchasedContent: data.purchasedContent || '', 
          features: data.features || [],
          feeNumeric: feeValue, // Used for sorting and filtering
          isFreeCourse: isFree,
          price: data.fee && feeValue > 0 ? `₹${data.fee}` : 'Free',
          imageUrl: ytThumbnail || data.imageUrl || colorBgClasses[idx % colorBgClasses.length].img,
          youtubeVideoId: ytVideoId,
          likes: data.likes || 0,
          likedNumbers: data.likedNumbers || [],
          comments: data.comments || [],
          visibility: data.visibility || 'public',
        };
      });

      setCourses(courseList);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching data from Firebase:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoursesAndCategories();
  }, []);

  useEffect(() => {
    if (resetSignal > 0 && activeTab === 'detail') {
      setActiveTab('subcategories');
      setCurrentActiveCourse(null);
    }
  }, [resetSignal]);

  const toggleCardExpand = (index) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const openSubCategoryCourses = (subName) => {
    setSelectedSubCategoryName(subName);
    setActiveTab('courses');
    setPriceTypeFilter('all');
    setSortBy('default');
  };

  const openCourseDetail = async (course) => {
    setLoadingDetail(true);
    setCurrentActiveCourse(course);
    setActiveTab('detail');
    if (onDetailToggle) onDetailToggle(true);

    setEditingCommentId(null);
    setReplyingToId(null);

    try {
      const docRef = doc(db, 'courses', course.id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const liveData = docSnap.data();
        setLikesCount(liveData.likes || 0);
        setLikedNumbers(liveData.likedNumbers || []);
        setComments(liveData.comments || []);
      } else {
        setLikesCount(course.likes || 0);
        setLikedNumbers(course.likedNumbers || []);
        setComments(course.comments || []);
      }
    } catch (error) {
      console.error("Error fetching course detail from Firebase:", error);
      setLikesCount(course.likes || 0);
      setLikedNumbers(course.likedNumbers || []);
      setComments(course.comments || []);
    } finally {
      setLoadingDetail(false);
    }
  };

  const goToSubcategoriesView = () => {
    setActiveTab('subcategories');
    setCurrentActiveCourse(null);
    if (onDetailToggle) onDetailToggle(false);
    fetchCoursesAndCategories();
  };

  const goToCoursesListView = () => {
    setActiveTab('courses');
    setCurrentActiveCourse(null);
    if (onDetailToggle) onDetailToggle(false);
  };

  const handleCourseLike = async () => {
    if (!userName.trim() || !userPhone.trim()) {
      alert("Like karne ke liye kripya pehle apna Name aur 10-digit Mobile Number dalein!");
      return;
    }

    if (userPhone.trim().length < 10) {
      alert("Kripya sahi 10-digit mobile number dalein!");
      return;
    }

    if (!currentActiveCourse?.id) return;
    const cleanPhone = userPhone.trim();
    const courseRef = doc(db, 'courses', currentActiveCourse.id);

    let updatedLikedNumbers = [...likedNumbers];
    let newCount = likesCount;

    if (updatedLikedNumbers.includes(cleanPhone)) {
      updatedLikedNumbers = updatedLikedNumbers.filter(p => p !== cleanPhone);
      newCount = Math.max(0, likesCount - 1);
      alert("Aapka like hata diya gaya hai.");
    } else {
      updatedLikedNumbers.push(cleanPhone);
      newCount = likesCount + 1;
      alert("Shukriya! Course ko like kar diya gaya hai.");
    }

    try {
      await updateDoc(courseRef, {
        likes: newCount,
        likedNumbers: updatedLikedNumbers
      });

      setLikesCount(newCount);
      setLikedNumbers(updatedLikedNumbers);
    } catch (error) {
      console.error("Firebase update error:", error);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!userName.trim() || !userPhone.trim() || !commentText.trim() || !currentActiveCourse) return;

    if (userPhone.trim().length < 10) {
      alert("Kripya sahi 10-digit mobile number dalein!");
      return;
    }

    setIsSubmitting(true);
    const courseRef = doc(db, 'courses', currentActiveCourse.id);

    const newComment = {
      id: Date.now().toString(),
      author: userName.trim(),
      phone: userPhone.trim(),
      text: commentText.trim(),
      createdAt: new Date().toISOString(),
      commentLikes: 0,
      commentLikedNumbers: [],
      replies: []
    };

    const updatedComments = [newComment, ...comments];

    try {
      await updateDoc(courseRef, { comments: updatedComments });
      setComments(updatedComments);
      setCommentText('');
      setIsSubmitting(false);
      alert("Aapka comment post ho gaya hai!");
    } catch (error) {
      console.error("Comment post error:", error);
      setIsSubmitting(false);
    }
  };

  const handlePostReply = async (parentCommentId) => {
    if (!replyName.trim() || !replyPhone.trim() || !replyText.trim() || !currentActiveCourse) {
      alert("Kripya Name, Mobile Number aur Reply text poora bharein!");
      return;
    }

    if (replyPhone.trim().length < 10) {
      alert("Kripya sahi 10-digit mobile number dalein!");
      return;
    }

    const courseRef = doc(db, 'courses', currentActiveCourse.id);

    const newReply = {
      id: Date.now().toString(),
      author: replyName.trim(),
      phone: replyPhone.trim(),
      text: replyText.trim(),
      createdAt: new Date().toISOString()
    };

    const updatedComments = comments.map(c => {
      if (c.id === parentCommentId) {
        return {
          ...c,
          replies: [...(c.replies || []), newReply]
        };
      }
      return c;
    });

    try {
      await updateDoc(courseRef, { comments: updatedComments });
      setComments(updatedComments);
      setReplyingToId(null);
      setReplyText('');
      alert("Reply post ho gaya hai!");
    } catch (error) {
      console.error("Reply error:", error);
    }
  };

  const handleSaveEditedComment = async (commentId, ownerPhone) => {
    const confirmPhone = prompt("Aapne jis Mobile Number से comment kiya tha, woh yahan darj karein:");
    if (!confirmPhone || confirmPhone.trim() !== ownerPhone) {
      alert("Mobile Number match nahi hua! Aap sirf apna hi comment edit kar sakte hain.");
      return;
    }

    if (!editText.trim() || !currentActiveCourse?.id) return;

    const courseRef = doc(db, 'courses', currentActiveCourse.id);
    const updatedComments = comments.map(c => {
      if (c.id === commentId) {
        return { ...c, text: editText.trim(), isEdited: true };
      }
      return c;
    });

    try {
      await updateDoc(courseRef, { comments: updatedComments });
      setComments(updatedComments);
      setEditingCommentId(null);
      setEditText('');
      alert("Comment update ho gaya!");
    } catch (error) {
      console.error("Edit error:", error);
    }
  };

  const handleDeleteComment = async (commentId, ownerPhone) => {
    const confirmPhone = prompt("Aapne jis Mobile Number से comment kiya tha, woh yahan darj karein:");
    if (!confirmPhone || confirmPhone.trim() !== ownerPhone) {
      alert("Mobile Number match nahi hua! Aap sirf apna hi comment delete kar sakte hain.");
      return;
    }

    if (!currentActiveCourse?.id) return;
    if (!window.confirm("Kya aap waqai is comment को delete करना chahte hain?")) return;

    const courseRef = doc(db, 'courses', currentActiveCourse.id);
    const updatedComments = comments.filter(c => c.id !== commentId);

    try {
      await updateDoc(courseRef, { comments: updatedComments });
      setComments(updatedComments);
      alert("Comment delete ho gaya!");
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px', color: '#4f46e5', fontWeight: 'bold' }}>
        Firebase se data load ho raha hai...
      </div>
    );
  }

  return (
    <section className="sadhna-section" id="sadhna">
      <div className="sadhna-wrapper">
        <div className="sadhna-container">

          {/* ===================== VIEW 3: FULL DETAILS VIEW ===================== */}
          {activeTab === 'detail' && currentActiveCourse ? (
            <SadhnaFullDetails
              currentActiveCourse={currentActiveCourse}
              selectedCategory={selectedCategory}
              selectedSubCategoryName={selectedSubCategoryName}
              goToSubcategoriesView={goToSubcategoriesView}
              goToCoursesListView={goToCoursesListView}
              handleCourseLike={handleCourseLike}
              likesCount={likesCount}
              userName={userName}
              setUserName={setUserName}
              userPhone={userPhone}
              setUserPhone={setUserPhone}
              commentText={commentText}
              setCommentText={setCommentText}
              handlePostComment={handlePostComment}
              isSubmitting={isSubmitting}
              comments={comments}
              maskPhoneNumber={maskPhoneNumber}
              editingCommentId={editingCommentId}
              editText={editText}
              setEditText={setEditText}
              handleSaveEditedComment={handleSaveEditedComment}
              handleDeleteComment={handleDeleteComment}
              replyingToId={replyingToId}
              replyName={replyName}
              setReplyName={setReplyName}
              replyPhone={replyPhone}
              setReplyPhone={setReplyPhone}
              replyText={replyText}
              setReplyText={setReplyText}
              handlePostReply={handlePostReply}
            />
          ) : (
            <>
              {/* COURSES LIST BREADCRUMB */}
              {activeTab === 'courses' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', padding: '10px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px' }}>
                  <span style={{ cursor: 'pointer', color: '#4f46e5', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }} onClick={goToSubcategoriesView}>
                    <i className="fa-solid fa-house"></i> Home
                  </span>
                  <span style={{ color: '#94a3b8' }}>/</span>
                  <span style={{ cursor: 'pointer', color: '#4f46e5', fontWeight: '600' }} onClick={goToSubcategoriesView}>
                    {selectedCategory?.name || 'Category'}
                  </span>
                  <span style={{ color: '#94a3b8' }}>/</span>
                  <span style={{ color: '#1e293b', fontWeight: '700' }}>{selectedSubCategoryName}</span>
                </div>
              )}

              {/* SEARCH & HEADER */}
              {activeTab === 'subcategories' && (
                <div className="sadhna-header-row">
                  <div>
                    <h2 className="sadhna-title">
                      <i className="fa-solid fa-graduation-cap"></i> Sadhna Categories Hub
                    </h2>
                    <p className="sadhna-subtitle">Explore category topics and nested courses below</p>
                  </div>

                  <div className="sadhna-search-box">
                    <i className="fa-solid fa-magnifying-glass"></i>
                    <input
                      type="text"
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* CATEGORIES BUTTONS */}
              {activeTab === 'subcategories' && (
                <div className="sadhna-categories-box">
                  <div className="sadhna-categories-scroll">
                    {categories.map((cat) => {
                      const isSelected = selectedCategory?.docId === cat.docId;
                      return (
                        <button
                          key={cat.docId}
                          onClick={() => {
                            setSelectedCategory(cat);
                            setSelectedSubCategoryName(null);
                            setActiveTab('subcategories');
                          }}
                          className={`sadhna-cat-btn ${isSelected ? 'active' : ''}`}
                        >
                          <i className="fa-solid fa-layer-group"></i> {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* VIEW 1: SUBCATEGORY GRID */}
              {activeTab === 'subcategories' && (
                <div style={{ marginTop: '30px' }}>
                  <div style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', color: '#fff', padding: '24px 30px', borderRadius: '12px', marginBottom: '30px', boxShadow: '0 4px 15px rgba(79, 70, 229, 0.2)' }}>
                    <span style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px', background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '20px' }}>Active Category</span>
                    <h1 style={{ margin: '10px 0 5px 0', fontSize: '28px' }}>{selectedCategory?.name}</h1>
                    <p style={{ margin: 0, opacity: 0.9, fontSize: '15px' }}>
                      Neeche diye gaye subcategory buttons par click karke uske andar ke saare courses explore karein.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                    {selectedCategory?.subCategories?.length > 0 ? (
                      selectedCategory.subCategories.map((subName, index) => {
                        const subCoursesCount = courses.filter(
                          (c) => 
                            (c.categoryName === selectedCategory?.name || c.categoryName.trim().toLowerCase() === selectedCategory?.name?.trim().toLowerCase()) && 
                            c.subCategory.trim().toLowerCase() === subName.trim().toLowerCase() && 
                            c.visibility === 'public'
                        ).length;

                        return (
                          <button
                            key={index}
                            onClick={() => openSubCategoryCourses(subName)}
                            className="btn-26-style"
                            style={{ position: 'relative', padding: '20px 24px', fontSize: '16px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#4f46e5', background: 'rgba(79, 70, 229, 0.05)', border: '2px solid #4f46e5', borderRadius: '12px', cursor: 'pointer', outline: 'none', overflow: 'hidden', zIndex: 1, boxShadow: '0 4px 15px rgba(79, 70, 229, 0.15)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                          >
                            <span>{subName}</span>
                            <span style={{ fontSize: '12px', fontWeight: '400', opacity: 0.8, textTransform: 'none' }}>
                              {subCoursesCount} {subCoursesCount === 1 ? 'Course Available' : 'Courses Available'}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div style={{ padding: '20px', textAlign: 'center', background: '#fff', borderRadius: '8px', gridColumn: '1 / -1' }}>
                        No subcategories found for this category.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: COURSES CARDS */}
              {activeTab === 'courses' && (
                <div style={{ marginTop: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                    <h3 style={{ margin: 0, color: '#333' }}>
                      Courses in "{selectedSubCategoryName}"
                    </h3>
                    <button onClick={goToSubcategoriesView} style={{ background: '#f3f4f6', border: '1px solid #d1d5db', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', color: '#374151' }}>
                      <i className="fa-solid fa-arrow-left"></i> Back to Categories
                    </button>
                  </div>

                  {/* 🌟 ADVANCED PRICE FILTER & SORT SECTION */}
                  <div style={{ background: '#ffffff', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px' }}>
                      {/* Price Type Buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '600', fontSize: '14px', color: '#475569' }}>
                          <i className="fa-solid fa-filter" style={{ color: '#4f46e5', marginRight: '6px' }}></i> Type:
                        </span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button 
                            onClick={() => setPriceTypeFilter('all')}
                            style={{ padding: '6px 12px', borderRadius: '6px', border: priceTypeFilter === 'all' ? '1.5px solid #4f46e5' : '1px solid #cbd5e1', background: priceTypeFilter === 'all' ? '#4f46e5' : '#f8fafc', color: priceTypeFilter === 'all' ? '#fff' : '#334155', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                          >
                            All
                          </button>
                          <button 
                            onClick={() => setPriceTypeFilter('free')}
                            style={{ padding: '6px 12px', borderRadius: '6px', border: priceTypeFilter === 'free' ? '1.5px solid #10b981' : '1px solid #cbd5e1', background: priceTypeFilter === 'free' ? '#10b981' : '#f8fafc', color: priceTypeFilter === 'free' ? '#fff' : '#334155', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                          >
                            Free
                          </button>
                          <button 
                            onClick={() => setPriceTypeFilter('paid')}
                            style={{ padding: '6px 12px', borderRadius: '6px', border: priceTypeFilter === 'paid' ? '1.5px solid #f59e0b' : '1px solid #cbd5e1', background: priceTypeFilter === 'paid' ? '#f59e0b' : '#f8fafc', color: priceTypeFilter === 'paid' ? '#fff' : '#334155', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                          >
                            Paid
                          </button>
                        </div>
                      </div>

                      {/* Sorting options */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontWeight: '600', fontSize: '14px', color: '#475569' }}>Sort:</span>
                        <select 
                          value={sortBy} 
                          onChange={(e) => setSortBy(e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', background: '#fff', cursor: 'pointer' }}
                        >
                          <option value="default">Default</option>
                          <option value="low-high">Price: Low to High</option>
                          <option value="high-low">Price: High to Low</option>
                        </select>
                      </div>

                      {/* Keyword Search */}
                      <div style={{ position: 'relative', minWidth: '200px', flex: '1', maxWidth: '280px' }}>
                        <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '13px' }}></i>
                        <input 
                          type="text"
                          placeholder="Search course..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          style={{ width: '100%', padding: '6px 12px 6px 34px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none' }}
                        />
                      </div>
                    </div>

                    {/* Max Price Range Slider (Appears only if Paid or All is selected) */}
                    {priceTypeFilter !== 'free' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', paddingTop: '10px', borderTop: '1px dashed #e2e8f0', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>
                          Max Budget: <strong style={{ color: '#4f46e5' }}>₹{maxPriceLimit.toLocaleString()}</strong>
                        </span>
                        <input 
                          type="range" 
                          min="0" 
                          max="100000" 
                          step="1000" 
                          value={maxPriceLimit} 
                          onChange={(e) => setMaxPriceLimit(Number(e.target.value))}
                          style={{ flex: '1', minWidth: '200px', accentColor: '#4f46e5', cursor: 'pointer' }}
                        />
                        <button 
                          onClick={() => setMaxPriceLimit(100000)}
                          style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                        >
                          Reset Slider
                        </button>
                      </div>
                    )}

                  </div>

                  {/* COURSES GRID WITH FILTER & SORT APPLIED */}
                  <div className="sadhna-grid">
                    {courses
                      .filter((item) => {
                        const matchesCategory = (item.categoryName === selectedCategory?.name || item.categoryName.trim().toLowerCase() === selectedCategory?.name?.trim().toLowerCase());
                        const matchesSubCategory = item.subCategory.trim().toLowerCase() === selectedSubCategoryName?.trim().toLowerCase();
                        const isPublic = item.visibility === 'public';

                        // Price Type Filter
                        let matchesPriceType = true;
                        if (priceTypeFilter === 'free') matchesPriceType = item.isFreeCourse;
                        if (priceTypeFilter === 'paid') matchesPriceType = !item.isFreeCourse;

                        // Max Price Slider filter for paid items
                        let matchesBudget = true;
                        if (!item.isFreeCourse && priceTypeFilter !== 'free') {
                          matchesBudget = item.feeNumeric <= maxPriceLimit;
                        }

                        // Search Query filter
                        let matchesSearch = true;
                        if (searchQuery.trim()) {
                          const query = searchQuery.toLowerCase();
                          matchesSearch = item.title.toLowerCase().includes(query) || item.fullDescription.toLowerCase().includes(query);
                        }

                        return matchesCategory && matchesSubCategory && isPublic && matchesPriceType && matchesBudget && matchesSearch;
                      })
                      .sort((a, b) => {
                        if (sortBy === 'low-high') return a.feeNumeric - b.feeNumeric;
                        if (sortBy === 'high-low') return b.feeNumeric - a.feeNumeric;
                        return 0; // default order
                      })
                      .map((item, index) => {
                        const isExpanded = expandedCards[index];
                        return (
                          <div key={item.id} className="sadhna-card">
                            <div className="sadhna-img-box" style={{ position: 'relative' }}>
                              <img src={item.imageUrl} alt={item.title} />
                              <span style={{ position: 'absolute', top: '10px', right: '10px', background: item.isFreeCourse ? 'rgba(16, 185, 129, 0.9)' : 'rgba(245, 158, 11, 0.9)', color: '#fff', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', backdropFilter: 'blur(4px)' }}>
                                {item.price}
                              </span>
                              {item.youtubeVideoId && (
                                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'rgba(0, 0, 0, 0.7)', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '18px', pointerEvents: 'none' }}>
                                  <i className="fa-solid fa-play"></i>
                                </div>
                              )}
                            </div>

                            <div className="sadhna-card-body">
                              <h3 className="sadhna-card-title">{item.title}</h3>
                              <p className="sadhna-card-desc">
                                {isExpanded ? item.fullDescription : `${item.shortDescription}...`}
                              </p>
                              {item.fullDescription.length > item.shortDescription.length + 3 && (
                                <button onClick={() => toggleCardExpand(index)} style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', padding: '4px 0', fontSize: '13px', fontWeight: '600', marginTop: '4px' }}>
                                  {isExpanded ? 'Show Less' : 'Show More'}
                                </button>
                              )}
                            </div>

                            <div className="sadhna-card-footer">
                              <span className="sadhna-price">{item.price}</span>
                              <button onClick={() => openCourseDetail(item)} className="sadhna-read-more">
                                Full Details <i className="fa-solid fa-arrow-right"></i>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Empty state handler */}
                  {courses.filter((item) => {
                    const matchesCategory = (item.categoryName === selectedCategory?.name || item.categoryName.trim().toLowerCase() === selectedCategory?.name?.trim().toLowerCase());
                    const matchesSubCategory = item.subCategory.trim().toLowerCase() === selectedSubCategoryName?.trim().toLowerCase();
                    const isPublic = item.visibility === 'public';
                    let matchesPriceType = true;
                    if (priceTypeFilter === 'free') matchesPriceType = item.isFreeCourse;
                    if (priceTypeFilter === 'paid') matchesPriceType = !item.isFreeCourse;
                    let matchesBudget = true;
                    if (!item.isFreeCourse && priceTypeFilter !== 'free') {
                      matchesBudget = item.feeNumeric <= maxPriceLimit;
                    }
                    let matchesSearch = true;
                    if (searchQuery.trim()) {
                      const query = searchQuery.toLowerCase();
                      matchesSearch = item.title.toLowerCase().includes(query) || item.fullDescription.toLowerCase().includes(query);
                    }
                    return matchesCategory && matchesSubCategory && isPublic && matchesPriceType && matchesBudget && matchesSearch;
                  }).length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', background: '#fff', borderRadius: '8px', marginTop: '20px', color: '#64748b' }}>
                      Aapke select kiye gaye price range ya filter ke anusaar koi course uplabdh nahi hai.
                    </div>
                  )}
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </section>
  );
}

export default Sadhna;