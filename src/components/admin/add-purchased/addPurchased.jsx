import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase.js';
import { collection, getDocs, doc, setDoc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import './addPurchased.css';

// Helper function to safely parse amounts
const parseAmount = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Helper function to calculate correct status string
const calculatePaymentStatus = (fee, paid) => {
  const remaining = Math.max(0, fee - paid);
  if (fee > 0 && paid === 0) return "Pending Verification";
  if (remaining > 0 && paid > 0) return "PARTIAL PAID";
  if (remaining === 0) return "FULL PAID";
  return "Pending Verification";
};

function AdminPurchased() {
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  
  // Selection States for Form
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [totalFeeInput, setTotalFeeInput] = useState('');
  const [amountPaidInput, setAmountPaidInput] = useState('');
  const [statusInput, setStatusInput] = useState('Pending Verification');
  
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Inline Edit Row State
  const [editingRowId, setEditingRowId] = useState(null);
  const [inlineFee, setInlineFee] = useState(0);
  const [inlinePaid, setInlinePaid] = useState(0);
  const [inlineStatus, setInlineStatus] = useState('');

  // 1. Fetch Users, Courses, and Purchases directly from top-level root collections
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);

      // Fetch All Users, Courses, & Purchases in Parallel from Root Collections
      const [usersSnap, coursesSnap, purchasesSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'courses')),
        getDocs(collection(db, 'purchases'))
      ]);

      const userList = usersSnap.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setUsers(userList);

      const courseList = coursesSnap.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setCourses(courseList);

      // Extract Unique Categories
      const uniqueCategories = [...new Set(courseList.map(c => c.courseCategoryName || c.categoryName || 'General'))];
      setCategories(uniqueCategories);

      // Map root-level 'purchases' collection items
      const purchaseList = purchasesSnap.docs.map(pDoc => {
        const pData = pDoc.data();
        const cId = pData.courseId;
        const matchedCourse = courseList.find(c => c.id === cId);
        const matchedUser = userList.find(u => u.id === pData.userId);

        const fee = parseAmount(pData.price || pData.totalFee || matchedCourse?.fee || matchedCourse?.price || 0);
        const paid = parseAmount(pData.paidAmount !== undefined ? pData.paidAmount : (pData.status === 'FULL PAID' || pData.status === 'approved' ? fee : 0));
        const remaining = Math.max(0, fee - paid);

        return {
          id: pDoc.id,
          userId: pData.userId || '',
          userEmail: pData.userEmail || matchedUser?.email || 'No Email',
          userName: pData.userName || matchedUser?.displayName || matchedUser?.name || 'User',
          courseId: cId || '',
          courseTitle: pData.courseTitle || matchedCourse?.title || matchedCourse?.courseTitle || 'Course Removed',
          category: matchedCourse ? (matchedCourse.courseCategoryName || matchedCourse.categoryName || 'General') : 'N/A',
          totalFee: fee,
          paidAmount: paid,
          remainingAmount: remaining,
          paymentStatus: pData.status || calculatePaymentStatus(fee, paid),
          assignedAt: pData.createdAt || pData.assignedAt || 'N/A'
        };
      });

      setPurchases(purchaseList);
      setLoading(false);
    } catch (err) {
      console.error('Data loading error:', err);
      setLoading(false);
    }
  };

  // Filter courses based on selected category
  const filteredCoursesForDropdown = selectedCategory 
    ? courses.filter(c => (c.courseCategoryName || c.categoryName) === selectedCategory)
    : courses;

  // Auto-fill fee on course selection
  const handleCourseSelectChange = (cId) => {
    setSelectedCourseId(cId);
    const selectedCourseObj = courses.find(c => c.id === cId);
    if (selectedCourseObj) {
      const fee = parseAmount(selectedCourseObj.fee || selectedCourseObj.price || 0);
      setTotalFeeInput(fee);
      setAmountPaidInput(fee);
      setStatusInput("FULL PAID");
    } else {
      setTotalFeeInput('');
      setAmountPaidInput('');
      setStatusInput("Pending Verification");
    }
  };

  // 2. Assign Purchase to Root 'purchases' Collection
  const handleAssignPurchase = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !selectedCourseId) {
      alert("Kripya User aur Course dono select karein.");
      return;
    }

    const selectedUserObj = users.find(u => u.id === selectedUserId);
    const selectedCourseObj = courses.find(c => c.id === selectedCourseId);

    try {
      setIsSubmitting(true);
      const fee = parseAmount(totalFeeInput);
      const paid = parseAmount(amountPaidInput);
      const computedStatus = statusInput || calculatePaymentStatus(fee, paid);

      // Create a unique doc in root-level 'purchases' collection
      const newPurchaseDocRef = doc(collection(db, 'purchases'));

      const newPurchasePayload = {
        courseId: selectedCourseId,
        courseTitle: selectedCourseObj ? (selectedCourseObj.title || selectedCourseObj.courseTitle) : '',
        userId: selectedUserId,
        userEmail: selectedUserObj?.email || '',
        userName: selectedUserObj?.displayName || selectedUserObj?.name || 'User',
        price: `₹${fee}`,
        totalFee: fee,
        paidAmount: paid,
        status: computedStatus,
        createdAt: new Date().toISOString()
      };

      await setDoc(newPurchaseDocRef, newPurchasePayload);

      alert("Root 'purchases' collection mein entry safaltapurvak add ho gayi!");
      
      setSelectedUserId('');
      setSelectedCategory('');
      setSelectedCourseId('');
      setTotalFeeInput('');
      setAmountPaidInput('');
      setStatusInput('Pending Verification');
      setIsSubmitting(false);

      fetchInitialData();
    } catch (error) {
      console.error("Purchase assign karne mein error:", error);
      alert("Access update karne mein samasya aayi.");
      setIsSubmitting(false);
    }
  };

  // Start Inline Editing
  const handleStartInlineEdit = (item) => {
    setEditingRowId(item.id);
    setInlineFee(item.totalFee);
    setInlinePaid(item.paidAmount);
    setInlineStatus(item.paymentStatus);
  };

  // Inline Save to Root 'purchases' Collection
  const handleSaveInlineEdit = async (item) => {
    const updatedFee = parseAmount(inlineFee);
    const updatedPaid = parseAmount(inlinePaid);
    const updatedRemaining = Math.max(0, updatedFee - updatedPaid);
    const updatedStatus = inlineStatus || calculatePaymentStatus(updatedFee, updatedPaid);

    // Optimistic UI Update
    setPurchases(prev => prev.map(p => {
      if (p.id === item.id) {
        return {
          ...p,
          totalFee: updatedFee,
          paidAmount: updatedPaid,
          remainingAmount: updatedRemaining,
          paymentStatus: updatedStatus
        };
      }
      return p;
    }));

    setEditingRowId(null);

    // Sync to root-level 'purchases' collection
    try {
      const purchaseDocRef = doc(db, 'purchases', item.id);
      await updateDoc(purchaseDocRef, {
        totalFee: updatedFee,
        paidAmount: updatedPaid,
        price: `₹${updatedFee}`,
        status: updatedStatus,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Inline save error:", err);
      alert("Background sync mein error aaya.");
      fetchInitialData();
    }
  };

  // Delete Record from Root 'purchases' Collection
  const handleDeletePurchase = async (item) => {
    const confirmDelete = window.confirm(`Kya aap sach me "${item.userName}" ke liye "${item.courseTitle}" ka record delete karna chahte hain?`);
    if (!confirmDelete) return;

    setPurchases(prev => prev.filter(p => p.id !== item.id));

    try {
      const purchaseDocRef = doc(db, 'purchases', item.id);
      await deleteDoc(purchaseDocRef);
      alert("Root collection se purchase record delete ho gaya hai!");
    } catch (err) {
      console.error("Delete record error:", err);
      alert("Record delete karne me problem aayi.");
      fetchInitialData();
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (filteredPurchases.length === 0) {
      alert("Export karne ke liye koi data nahi hai.");
      return;
    }

    const headers = ["User Name", "User Email", "Course Title", "Category", "Total Fee (INR)", "Paid Amount (INR)", "Remaining Balance (INR)", "Payment Status"];
    const rows = filteredPurchases.map(item => [
      `"${item.userName.replace(/"/g, '""')}"`,
      `"${item.userEmail}"`,
      `"${item.courseTitle.replace(/"/g, '""')}"`,
      `"${item.category}"`,
      item.totalFee,
      item.paidAmount,
      item.remainingAmount,
      `"${item.paymentStatus}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Account_Settlement_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter Logic
  const filteredPurchases = purchases.filter(p => {
    const matchesSearch = p.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.courseTitle.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Financial Summary Totals
  const totalRevenueEnrolled = purchases.reduce((sum, p) => sum + p.totalFee, 0);
  const totalCollectedAmount = purchases.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPendingDues = purchases.reduce((sum, p) => sum + p.remainingAmount, 0);

  if (loading) {
    return (
      <div className="admin-purchased-loading" style={{ textAlign: 'center', padding: '80px' }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '28px', color: '#4f46e5' }}></i>
        <p style={{ marginTop: '10px', color: '#64748b' }}>Account settlement data load ho raha hai...</p>
      </div>
    );
  }

  return (
    <div className="admin-purchased-container" style={{ padding: '20px', maxWidth: '1250px', margin: '0 auto' }}>
      
      {/* FINANCIAL SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '25px' }}>
        <div style={{ background: '#fff', padding: '18px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>TOTAL ENROLLED RECORDS</span>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#4f46e5', marginTop: '4px' }}>{purchases.length}</div>
        </div>
        <div style={{ background: '#fff', padding: '18px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>TOTAL COURSE VALUE</span>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#1e293b', marginTop: '4px' }}>₹{totalRevenueEnrolled}</div>
        </div>
        <div style={{ background: '#fff', padding: '18px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>TOTAL COLLECTED (PAID)</span>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#16a34a', marginTop: '4px' }}>₹{totalCollectedAmount}</div>
        </div>
        <div style={{ background: '#fff', padding: '18px', borderRadius: '10px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>TOTAL PENDING DUES</span>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: totalPendingDues > 0 ? '#dc2626' : '#16a34a', marginTop: '4px' }}>₹{totalPendingDues}</div>
        </div>
      </div>

      {/* FORM: Assign Course */}
      <div style={{ background: '#fff', padding: '24px', borderRadius: '10px', marginBottom: '30px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <h2 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '15px' }}>
          ➕ Assign Course & Root Account Settlement Entry
        </h2>
        
        <form onSubmit={handleAssignPurchase} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', alignItems: 'end' }}>
          
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Select User:</label>
            <select 
              value={selectedUserId} 
              onChange={(e) => setSelectedUserId(e.target.value)} 
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            >
              <option value="">-- Choose User --</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.displayName || u.name || 'User'} ({u.email || u.id.slice(0, 6)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Filter Category:</label>
            <select 
              value={selectedCategory} 
              onChange={(e) => { setSelectedCategory(e.target.value); setSelectedCourseId(''); }}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            >
              <option value="">-- All Categories --</option>
              {categories.map((cat, idx) => (
                <option key={idx} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Select Course:</label>
            <select 
              value={selectedCourseId} 
              onChange={(e) => handleCourseSelectChange(e.target.value)} 
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            >
              <option value="">-- Choose Course --</option>
              {filteredCoursesForDropdown.map(c => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.fee ? `₹${c.fee}` : (c.price ? `${c.price}` : 'Free')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Total Fee (₹):</label>
            <input 
              type="number" 
              placeholder="e.g. 1000" 
              value={totalFeeInput} 
              onChange={(e) => setTotalFeeInput(e.target.value)}
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Amount Paid (₹):</label>
            <input 
              type="number" 
              placeholder="e.g. 500" 
              value={amountPaidInput} 
              onChange={(e) => setAmountPaidInput(e.target.value)}
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>Status:</label>
            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            >
              <option value="Pending Verification">Pending Verification ⏳</option>
              <option value="FULL PAID">FULL PAID (Approved) 🟢</option>
              <option value="PARTIAL PAID">PARTIAL PAID 🟡</option>
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <button 
              type="submit" 
              disabled={isSubmitting}
              style={{ width: '100%', padding: '11px 16px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {isSubmitting ? 'Saving...' : 'Save to Purchases Collection 🔓'}
            </button>
          </div>

        </form>
      </div>

      {/* Purchase Records & Settlement Table */}
      <div className="purchased-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h2 style={{ fontSize: '20px', color: '#1e293b', margin: 0 }}>Root Purchases Collection Records</h2>
          <p style={{ color: '#64748b', fontSize: '13px', margin: '4px 0 0 0' }}>Table ke andar direct values edit karein ya record delete karein.</p>
        </div>
        
        <button 
          onClick={exportToCSV}
          style={{ padding: '9px 16px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          📊 Export to CSV
        </button>
      </div>

      {/* SEARCH & STATUS FILTER */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap', background: '#fff', padding: '15px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
        <input 
          type="text" 
          placeholder="Search by user name, email or course..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ flex: 1, minWidth: '240px', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
        />
        <select 
          value={statusFilter} 
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#fff' }}
        >
          <option value="ALL">All Payment Status</option>
          <option value="FULL PAID">FULL PAID 🟢</option>
          <option value="PARTIAL PAID">PARTIAL PAID 🟡</option>
          <option value="Pending Verification">Pending Verification 🔴</option>
        </select>
      </div>

      {filteredPurchases.length === 0 ? (
        <div style={{ textAlign: 'center', background: '#fff', padding: '50px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          <p style={{ color: '#64748b' }}>Koi purchase record nahi mila.</p>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', overflowX: 'auto', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                <th style={{ padding: '12px 15px' }}>User / Email</th>
                <th style={{ padding: '12px 15px' }}>Course Title</th>
                <th style={{ padding: '12px 15px' }}>Total Fee (₹)</th>
                <th style={{ padding: '12px 15px' }}>Paid (₹)</th>
                <th style={{ padding: '12px 15px' }}>Remaining (₹)</th>
                <th style={{ padding: '12px 15px' }}>Status</th>
                <th style={{ padding: '12px 15px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.map((item) => {
                const isEditingThisRow = editingRowId === item.id;

                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: isEditingThisRow ? '#f0fdf4' : 'transparent' }}>
                    
                    {/* User Info */}
                    <td style={{ padding: '12px 15px' }}>
                      <div style={{ fontWeight: 'bold', color: '#1e293b' }}>{item.userName}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{item.userEmail}</div>
                    </td>

                    {/* Course Title */}
                    <td style={{ padding: '12px 15px' }}>
                      <div style={{ fontWeight: '600', color: '#334155' }}>{item.courseTitle}</div>
                      <span style={{ fontSize: '11px', background: '#e0e7ff', color: '#4338ca', padding: '2px 6px', borderRadius: '4px' }}>{item.category}</span>
                    </td>

                    {/* Total Fee Column */}
                    <td style={{ padding: '12px 15px' }}>
                      {isEditingThisRow ? (
                        <input 
                          type="number" 
                          value={inlineFee} 
                          onChange={(e) => setInlineFee(e.target.value)}
                          style={{ width: '90px', padding: '6px', borderRadius: '4px', border: '1px solid #10b981', fontWeight: 'bold' }}
                        />
                      ) : (
                        <strong style={{ color: '#1e293b' }}>₹{item.totalFee}</strong>
                      )}
                    </td>

                    {/* Paid Amount Column */}
                    <td style={{ padding: '12px 15px' }}>
                      {isEditingThisRow ? (
                        <input 
                          type="number" 
                          value={inlinePaid} 
                          onChange={(e) => setInlinePaid(e.target.value)}
                          style={{ width: '90px', padding: '6px', borderRadius: '4px', border: '1px solid #10b981', fontWeight: 'bold', color: '#16a34a' }}
                        />
                      ) : (
                        <strong style={{ color: '#16a34a' }}>₹{item.paidAmount}</strong>
                      )}
                    </td>

                    {/* Remaining Amount */}
                    <td style={{ padding: '12px 15px', fontWeight: 'bold', color: (isEditingThisRow ? Math.max(0, parseAmount(inlineFee) - parseAmount(inlinePaid)) : item.remainingAmount) > 0 ? '#dc2626' : '#16a34a' }}>
                      ₹{isEditingThisRow ? Math.max(0, parseAmount(inlineFee) - parseAmount(inlinePaid)) : item.remainingAmount}
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '12px 15px' }}>
                      {isEditingThisRow ? (
                        <select
                          value={inlineStatus}
                          onChange={(e) => setInlineStatus(e.target.value)}
                          style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}
                        >
                          <option value="Pending Verification">Pending Verification</option>
                          <option value="FULL PAID">FULL PAID</option>
                          <option value="PARTIAL PAID">PARTIAL PAID</option>
                        </select>
                      ) : (
                        <span style={{ 
                          padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          background: (item.paymentStatus === 'FULL PAID' || item.paymentStatus === 'approved') ? '#dcfce7' : (item.paymentStatus === 'PARTIAL PAID' ? '#fef3c7' : '#fee2e2'),
                          color: (item.paymentStatus === 'FULL PAID' || item.paymentStatus === 'approved') ? '#166534' : (item.paymentStatus === 'PARTIAL PAID' ? '#92400e' : '#991b1b')
                        }}>
                          {item.paymentStatus}
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td style={{ padding: '12px 15px', textAlign: 'center' }}>
                      {isEditingThisRow ? (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button 
                            onClick={() => handleSaveInlineEdit(item)}
                            style={{ padding: '6px 12px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}
                          >
                            💾 Save
                          </button>
                          <button 
                            onClick={() => setEditingRowId(null)}
                            style={{ padding: '6px 10px', background: '#94a3b8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                          >
                            ✖
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button 
                            onClick={() => handleStartInlineEdit(item)}
                            style={{ padding: '6px 10px', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}
                          >
                            ✏️ Edit
                          </button>
                          <button 
                            onClick={() => handleDeletePurchase(item)}
                            style={{ padding: '6px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      )}
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}

export default AdminPurchased;