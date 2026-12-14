import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { auth, db } from '../../firebase.js';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, getDoc, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { decryptContent } from '../admin/encription/encriptionHelper.js';

function SadhnaFullDetails({
  currentActiveCourse: propActiveCourse,
  selectedCategory,
  selectedSubCategoryName,
  goToSubcategoriesView,
  goToCoursesListView
}) {
  const navigate = useNavigate();
  const { id: urlCourseId } = useParams();

  const [currentUser, setCurrentUser] = useState(null);
  const [isUserLoggedIn, setIsUserLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState('User');
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  
  const [fetchedCourse, setFetchedCourse] = useState(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [isFavorite, setIsFavorite] = useState(false);
  const [favDocId, setFavDocId] = useState(null);
  const [isPurchased, setIsPurchased] = useState(false);
  const [purchaseStatus, setPurchaseStatus] = useState('');

  // 🌟 Like System States
  const [likesCount, setLikesCount] = useState(0);
  const [likedUsers, setLikedUsers] = useState([]);
  const [hasLiked, setHasLiked] = useState(false);

  // Comment & Reply states
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const hasValidPropCourse = propActiveCourse && (propActiveCourse.id || propActiveCourse.courseId || propActiveCourse.title);
  const currentActiveCourse = hasValidPropCourse ? propActiveCourse : fetchedCourse;
  const courseId = currentActiveCourse?.id || currentActiveCourse?.courseId || urlCourseId;

  // Fetch Auth State & User Role
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setIsUserLoggedIn(true);

        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const uData = userSnap.data();
            setUserRole(uData.role || 'User');
          } else {
            if (user.email === 'admin@gmail.com') {
              setUserRole('Admin');
            } else {
              setUserRole('User');
            }
          }
        } catch (err) {
          console.error("Error fetching user role:", err);
          setUserRole('User');
        }
      } else {
        setCurrentUser(null);
        setIsUserLoggedIn(false);
        setUserRole('Guest');
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Fetch Course details & comments
  useEffect(() => {
    const fetchCourseData = async () => {
      const targetId = urlCourseId || propActiveCourse?.id || propActiveCourse?.courseId;
      if (targetId) {
        try {
          setCourseLoading(true);
          const docRef = doc(db, 'courses', targetId);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const courseData = { id: docSnap.id, ...docSnap.data() };
            setFetchedCourse(courseData);
            setComments(courseData.comments || []);
            setLikesCount(courseData.likes || 0);
            const currentLikedArr = courseData.likedUsers || courseData.likedNumbers || [];
            setLikedUsers(currentLikedArr);

            if (currentUser && currentLikedArr.includes(currentUser.uid)) {
              setHasLiked(true);
            }
          }
        } catch (error) {
          console.error("Error fetching course:", error);
        } finally {
          setCourseLoading(false);
        }
      } else {
        setCourseLoading(false);
      }
    };

    fetchCourseData();
  }, [propActiveCourse, urlCourseId, currentUser]);

  // Check Favorite & Purchase Status
  useEffect(() => {
    if (!courseId || !currentUser) return;

    const checkUserInteractions = async () => {
      try {
        const favRef = collection(db, 'favorites');
        const qFav = query(favRef, where('userId', '==', currentUser.uid), where('courseId', '==', courseId));
        const favSnap = await getDocs(qFav);

        if (!favSnap.empty) {
          setIsFavorite(true);
          setFavDocId(favSnap.docs[0].id);
        } else {
          setIsFavorite(false);
          setFavDocId(null);
        }

        const purchasesRef = collection(db, 'purchases');
        const qPurchases = query(purchasesRef, where('userId', '==', currentUser.uid), where('courseId', '==', courseId));
        const purchaseSnap = await getDocs(qPurchases);

        if (!purchaseSnap.empty) {
          const pData = purchaseSnap.docs[0].data();
          const status = (pData.status || '').toLowerCase();
          setPurchaseStatus(pData.status || '');

          if (status.includes('approved') || status.includes('completed') || status.includes('paid')) {
            setIsPurchased(true);
          } else {
            setIsPurchased(false);
          }
        } else {
          setIsPurchased(false);
          setPurchaseStatus('');
        }
      } catch (error) {
        console.error("Error checking interaction status:", error);
      }
    };

    checkUserInteractions();
  }, [courseId, currentUser]);

  // 🌟 Working Like System Handler
  const handleCourseLike = async () => {
    if (!isUserLoggedIn || !currentUser) {
      alert("Course ko like karne ke liye kripya pehle Sign In karein!");
      navigate('/login');
      return;
    }

    if (!courseId) return;

    const courseRef = doc(db, 'courses', courseId);
    let updatedLikedUsers = [...likedUsers];
    let newLikesCount = likesCount;

    if (updatedLikedUsers.includes(currentUser.uid)) {
      // Unlike
      updatedLikedUsers = updatedLikedUsers.filter(id => id !== currentUser.uid);
      newLikesCount = Math.max(0, likesCount - 1);
      setHasLiked(false);
    } else {
      // Like
      updatedLikedUsers.push(currentUser.uid);
      newLikesCount = likesCount + 1;
      setHasLiked(true);
    }

    setLikesCount(newLikesCount);
    setLikedUsers(updatedLikedUsers);

    try {
      await updateDoc(courseRef, {
        likes: newLikesCount,
        likedUsers: updatedLikedUsers
      });
    } catch (error) {
      console.error("Like update error:", error);
      // Revert state on error
      setLikesCount(likesCount);
      setLikedUsers(likedUsers);
      setHasLiked(!hasLiked);
    }
  };

  const handleFavoriteClick = async () => {
    if (!isUserLoggedIn || !currentUser) {
      alert("Favorite mein add karne ke liye pehle Sign In karein!");
      navigate('/login');
      return;
    }

    try {
      setActionLoading(true);
      if (isFavorite && favDocId) {
        await deleteDoc(doc(db, 'favorites', favDocId));
        setIsFavorite(false);
        setFavDocId(null);
      } else {
        const newFavDoc = await addDoc(collection(db, 'favorites'), {
          userId: currentUser.uid,
          userEmail: currentUser.email || '',
          courseId: courseId,
          courseTitle: currentActiveCourse?.title || '',
          price: currentActiveCourse?.price || '',
          imageUrl: currentActiveCourse?.imageUrl || '',
          createdAt: new Date().toISOString()
        });
        setIsFavorite(true);
        setFavDocId(newFavDoc.id);
      }
    } catch (error) {
      console.error("Favorite Error:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePurchaseClick = async () => {
    if (!isUserLoggedIn || !currentUser) {
      alert("Course purchase karne ke liye pehle Sign In karein!");
      navigate('/login');
      return;
    }

    if (isPurchased) {
      alert("Aapne yeh course pehle hi purchase & unlock kar liya hai!");
      return;
    }

    try {
      setActionLoading(true);
      await addDoc(collection(db, 'purchases'), {
        courseId: courseId,
        courseTitle: currentActiveCourse?.title || '',
        userId: currentUser.uid,
        userEmail: currentUser.email || '',
        userName: currentUser.displayName || currentUser.email || 'User',
        price: currentActiveCourse?.price || '₹0',
        totalFee: currentActiveCourse?.fee || currentActiveCourse?.price || 0,
        paidAmount: 0,
        status: "Pending Verification",
        createdAt: new Date().toISOString()
      });
      setPurchaseStatus("Pending Verification");
      setShowPurchaseModal(true);
    } catch (error) {
      console.error("Purchase Error:", error);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Post Comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!isUserLoggedIn || !currentUser) {
      alert("Comment karne ke liye kripya pehle Sign In karein!");
      navigate('/login');
      return;
    }

    if (!commentText.trim() || !currentActiveCourse) return;

    setIsSubmitting(true);
    const courseRef = doc(db, 'courses', courseId);

    const newComment = {
      id: Date.now().toString(),
      userId: currentUser.uid,
      author: currentUser.displayName || currentUser.email.split('@')[0],
      role: userRole,
      text: commentText.trim(),
      createdAt: new Date().toISOString(),
      replies: []
    };

    const updatedComments = [newComment, ...comments];

    try {
      await updateDoc(courseRef, { comments: updatedComments });
      setComments(updatedComments);
      setCommentText('');
      alert("Aapka comment successfully post ho gaya hai!");
    } catch (error) {
      console.error("Comment post error:", error);
      alert("Comment post karne mein error aayi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Post Reply
  const handlePostReply = async (parentCommentId) => {
    if (!isUserLoggedIn || !currentUser) {
      alert("Reply karne ke liye pehle Sign In karein!");
      navigate('/login');
      return;
    }

    if (!replyText.trim()) {
      alert("Kripya reply text bharein!");
      return;
    }

    const courseRef = doc(db, 'courses', courseId);

    const newReply = {
      id: Date.now().toString(),
      userId: currentUser.uid,
      author: currentUser.displayName || currentUser.email.split('@')[0],
      role: userRole,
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
      alert("Reply successfully post ho gaya!");
    } catch (error) {
      console.error("Reply error:", error);
    }
  };

  if (courseLoading) {
    return <div style={{ textAlign: 'center', padding: '50px', fontSize: '18px', color: '#4f46e5' }}>Loading Course Details...</div>;
  }

  if (!currentActiveCourse) {
    return <div style={{ textAlign: 'center', padding: '50px', color: '#dc2626', fontSize: '16px' }}>Course data nahi mil paya.</div>;
  }

  const rawEncryptedContent = currentActiveCourse?.purchasedContent || currentActiveCourse?.purchased_content || '';
  const decryptedPurchasedContent = decryptContent(rawEncryptedContent);

  const getRoleBadgeStyle = (role) => {
    switch ((role || '').toLowerCase()) {
      case 'admin':
        return { background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' };
      case 'manager':
        return { background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a' };
      default:
        return { background: '#e0e7ff', color: '#4f46e5', border: '1px solid #c7d2fe' };
    }
  };

  return (
    <div style={{ marginTop: '20px', minHeight: '80vh', padding: '0 10px', width: '100%', boxSizing: 'border-box' }}>
      
      {/* BREADCRUMB */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '20px', padding: '12px 18px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: 'clamp(12px, 2vw, 14px)' }}>
        <span style={{ cursor: 'pointer', color: '#4f46e5', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }} onClick={goToSubcategoriesView}>
          <i className="fa-solid fa-house"></i> Home
        </span>
        <span style={{ color: '#94a3b8' }}>/</span>
        <span style={{ cursor: 'pointer', color: '#4f46e5', fontWeight: '600' }} onClick={goToSubcategoriesView}>
          {currentActiveCourse?.courseCategoryName || currentActiveCourse?.categoryName || selectedCategory?.name || 'Category'}
        </span>
        <span style={{ color: '#94a3b8' }}>/</span>
        <span style={{ cursor: 'pointer', color: '#4f46e5', fontWeight: '600' }} onClick={goToCoursesListView}>
          {currentActiveCourse?.subCategory || selectedSubCategoryName || 'Subcategory'}
        </span>
        <span style={{ color: '#94a3b8' }}>/</span>
        <span style={{ color: '#1e293b', fontWeight: '700', wordBreak: 'break-word' }}>
          {currentActiveCourse?.title}
        </span>
      </div>

      {/* NAVIGATION BUTTONS */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button onClick={goToCoursesListView} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', backgroundColor: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: 'clamp(12px, 2vw, 13px)' }}>
          <i className="fa-solid fa-arrow-left"></i> Back to Courses List
        </button>
        <button onClick={goToSubcategoriesView} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: 'clamp(12px, 2vw, 13px)' }}>
          <i className="fa-solid fa-layer-group"></i> Back to All Subcategories
        </button>
      </div>

      {/* ARTICLE BOX */}
      <div style={{ background: '#fff', padding: 'clamp(15px, 3vw, 30px)', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', wordBreak: 'break-word' }}>
        <div style={{ marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ background: '#e0e7ff', color: '#4f46e5', padding: '4px 12px', borderRadius: '20px', fontSize: 'clamp(11px, 2vw, 12px)', fontWeight: 'bold' }}>
            {currentActiveCourse?.courseCategoryName || currentActiveCourse?.categoryName} / {currentActiveCourse?.subCategory}
          </span>
          
          {isUserLoggedIn ? (
            <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 12px', borderRadius: '20px', fontSize: 'clamp(11px, 2vw, 12px)', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <i className="fa-solid fa-circle-check"></i> Logged in: {currentUser?.email}
            </span>
          ) : (
            <button 
              onClick={() => navigate('/login')}
              style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '20px', fontSize: 'clamp(11px, 2vw, 12px)', fontWeight: 'bold', cursor: 'pointer' }}
            >
              <i className="fa-solid fa-right-to-bracket"></i> Sign In
            </button>
          )}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {/* 🌟 Working Like Button */}
            <button 
              type="button"
              onClick={handleCourseLike} 
              style={{ background: hasLiked ? '#fee2e2' : '#f3f4f6', color: '#dc2626', border: '1px solid #fecaca', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: 'clamp(11px, 2vw, 13px)', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <i className={hasLiked ? "fa-solid fa-heart" : "fa-regular fa-heart"}></i> Like ({likesCount})
            </button>
            
            <button 
              type="button"
              disabled={actionLoading}
              onClick={handleFavoriteClick} 
              style={{ 
                background: isFavorite ? '#fef3c7' : '#f3f4f6', 
                color: isFavorite ? '#d97706' : '#374151', 
                border: isFavorite ? '1px solid #f59e0b' : '1px solid #d1d5db', 
                padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: 'clamp(11px, 2vw, 13px)', display: 'flex', alignItems: 'center', gap: '6px' 
              }}
            >
              <i className="fa-solid fa-star" style={{ color: isFavorite ? '#f59e0b' : '#94a3b8' }}></i> 
              {isFavorite ? 'Favorited' : 'Add to Favorite'}
            </button>

            <button 
              type="button"
              disabled={actionLoading}
              onClick={handlePurchaseClick} 
              style={{ 
                background: isPurchased ? '#059669' : (purchaseStatus.toLowerCase().includes('pending') ? '#f59e0b' : '#10b981'), 
                color: '#fff', border: 'none', padding: '6px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: 'clamp(11px, 2vw, 13px)', display: 'flex', alignItems: 'center', gap: '6px' 
              }}
            >
              <i className={isPurchased ? "fa-solid fa-unlock" : (purchaseStatus.toLowerCase().includes('pending') ? "fa-solid fa-hourglass-half" : "fa-solid fa-cart-shopping")}></i> 
              {isPurchased ? 'Purchased / Unlocked ✓' : (purchaseStatus.toLowerCase().includes('pending') ? 'Pending Approval ⏳' : 'Purchase Course')}
            </button>
          </div>
        </div>

        <h1 style={{ fontSize: 'clamp(20px, 4vw, 28px)', color: '#1f2937', marginBottom: '10px' }}>{currentActiveCourse?.title}</h1>
        <span style={{ margin: '15px 0', display: 'block', fontSize: 'clamp(18px, 3vw, 22px)', fontWeight: 'bold', color: '#4f46e5' }}>
          {currentActiveCourse?.price ? (currentActiveCourse.price.toString().startsWith('₹') ? currentActiveCourse.price : `₹${currentActiveCourse.price}`) : `₹${currentActiveCourse?.fee || 0}`}
        </span>

        {showPurchaseModal && (
          <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', padding: '20px', borderRadius: '10px', margin: '20px 0' }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#b45309', fontSize: '18px' }}>
              <i className="fa-solid fa-hourglass-half"></i> Purchase Request Sent (Pending Verification)
            </h3>
            <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#92400e', lineHeight: '1.6' }}>
              Aapki request root collection <strong>'purchases'</strong> mein <strong>Pending Verification</strong> status ke sath save ho gayi hai.
            </p>
            <button 
              onClick={() => setShowPurchaseModal(false)}
              style={{ background: '#d97706', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
            >
              Close / OK
            </button>
          </div>
        )}

        {/* VIDEO / IMAGE SECTION */}
        <div style={{ margin: '20px 0', borderRadius: '10px', overflow: 'hidden', position: 'relative', paddingTop: currentActiveCourse?.youtubeVideoId ? '56.25%' : '0', maxHeight: currentActiveCourse?.youtubeVideoId ? 'none' : '400px', background: '#000', width: '100%' }}>
          {currentActiveCourse?.youtubeVideoId ? (
            <iframe src={`https://www.youtube.com/embed/${currentActiveCourse.youtubeVideoId}?autoplay=1`} title={currentActiveCourse.title} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
          ) : (
            <img src={currentActiveCourse?.imageUrl} alt={currentActiveCourse?.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
        </div>

        {/* PUBLIC DESCRIPTION */}
        <div dangerouslySetInnerHTML={{ __html: currentActiveCourse?.rawDescription || currentActiveCourse?.description || currentActiveCourse?.fullDescription || '' }} style={{ margin: '20px 0', lineHeight: '1.8', color: '#374151', fontSize: 'clamp(14px, 2vw, 16px)' }} />

        {/* LOCKED / BLURRED DECRYPTED PURCHASED CONTENT (CENTERED & RESPONSIVE) */}
        <div style={{ marginTop: '25px', position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
          <div style={{ padding: '20px', background: '#f8fafc', textAlign: 'center' }}>
            <div style={{ fontSize: '14px', color: '#1e293b', marginBottom: '10px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <i className={isPurchased ? "fa-solid fa-lock-open" : "fa-solid fa-lock"} style={{ color: isPurchased ? '#059669' : '#dc2626' }}></i> 
              {isPurchased ? 'Unlocked Decrypted Exclusive Content:' : 'Exclusive Purchased Content (Locked):'}
            </div>

            <div 
              style={{ 
                filter: isPurchased ? 'none' : 'blur(8px)', 
                userSelect: isPurchased ? 'auto' : 'none',
                pointerEvents: isPurchased ? 'auto' : 'none',
                transition: 'filter 0.3s ease',
                minHeight: '60px',
                maxHeight: isPurchased ? 'none' : '100px',
                overflow: 'hidden',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'clamp(14px, 2vw, 16px)'
              }}
              dangerouslySetInnerHTML={{ 
                __html: decryptedPurchasedContent || '<p>No exclusive purchased content added yet.</p>' 
              }}
            />
          </div>

          {!isPurchased && (
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(255, 255, 255, 0.82)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '15px', textAlign: 'center', backdropFilter: 'blur(3px)', zIndex: 2 }}>
              <span style={{ fontSize: 'clamp(13px, 2vw, 14px)', fontWeight: 'bold', color: '#b91c1c', marginBottom: '8px' }}>
                🔒 Yeh content locked hai. Pura access pane ke liye course purchase karein!
              </span>
              <button 
                onClick={handlePurchaseClick}
                style={{ padding: '8px 16px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontSize: 'clamp(12px, 2vw, 13px)', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}
              >
                <i className="fa-solid fa-bag-shopping"></i> Purchase / Request Access Now
              </button>
            </div>
          )}
        </div>

        {/* COMMENTS SECTION WITH ROLE TAGS */}
        <div style={{ marginTop: '40px', borderTop: '1px solid #e5e7eb', paddingTop: '25px' }}>
          <h3 style={{ fontSize: 'clamp(16px, 2.5vw, 18px)', color: '#1e293b', marginBottom: '20px' }}>Discussion & Comments ({comments.length})</h3>

          {/* Comment Form */}
          {isUserLoggedIn ? (
            <form onSubmit={handlePostComment} style={{ background: '#f8fafc', padding: '20px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '30px', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 'bold', fontSize: '14px' }}>Posting as: {currentUser?.email}</span>
                <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold', ...getRoleBadgeStyle(userRole) }}>
                  {userRole}
                </span>
              </div>
              <textarea
                placeholder="Apna comment yahan likhein..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={3}
                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', marginBottom: '10px', boxSizing: 'border-box', fontSize: '14px' }}
                required
              />
              <button type="submit" disabled={isSubmitting} style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}>
                {isSubmitting ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          ) : (
            <div style={{ background: '#fef3c7', padding: '20px', borderRadius: '8px', marginBottom: '25px', textAlign: 'center', border: '1px solid #f59e0b' }}>
              <p style={{ margin: '0 0 10px 0', color: '#92400e', fontSize: '14px' }}>Comment karne ke liye kripya pehle sign in karein.</p>
              <button onClick={() => navigate('/login')} style={{ background: '#d97706', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>
                Sign In Now 🔑
              </button>
            </div>
          )}

          {/* Comments List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {comments.map((comment) => (
              <div key={comment.id} style={{ background: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#1e293b' }}>{comment.author}</span>
                    <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold', textTransform: 'uppercase', ...getRoleBadgeStyle(comment.role) }}>
                      {comment.role || 'User'}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>{new Date(comment.createdAt).toLocaleDateString()}</span>
                </div>

                <p style={{ margin: '0 0 10px 0', color: '#334151', fontSize: '14px', wordBreak: 'break-word' }}>{comment.text}</p>

                <button onClick={() => setReplyingToId(replyingToId === comment.id ? null : comment.id)} style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', padding: 0 }}>
                  <i className="fa-solid fa-reply"></i> Reply
                </button>

                {/* Replies Display */}
                {comment.replies && comment.replies.length > 0 && (
                  <div style={{ marginTop: '12px', paddingLeft: '15px', borderLeft: '2px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {comment.replies.map((reply) => (
                      <div key={reply.id} style={{ background: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#334151' }}>{reply.author}</span>
                          <span style={{ fontSize: '9px', padding: '1px 6px', borderRadius: '10px', fontWeight: 'bold', textTransform: 'uppercase', ...getRoleBadgeStyle(reply.role) }}>
                            {reply.role || 'User'}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '13px', color: '#475569', wordBreak: 'break-word' }}>{reply.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input Box */}
                {replyingToId === comment.id && (
                  <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      style={{ flex: 1, minWidth: '200px', padding: '8px', fontSize: '13px', borderRadius: '4px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                    <button onClick={() => handlePostReply(comment.id)} style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                      Send
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>

      </div>
    </div>
  );
}

export default SadhnaFullDetails;