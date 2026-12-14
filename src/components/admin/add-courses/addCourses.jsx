import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { db } from '../../../firebase.js';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { encryptContent, decryptContent } from '../encription/encriptionHelper.js'; // 🌟 Import encryption helper
import './addCourses.css';

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, 4, 5, 6, false] }, { font: [] }],
    [{ size: [] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }, { indent: '-1' }, { indent: '+1' }],
    [{ align: [] }],
    ['link', 'image', 'video'],
    ['clean']
  ],
};

const quillFormats = [
  'header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'blockquote',
  'color', 'background', 'list', 'indent', 'align', 'link', 'image', 'video'
];

function AddCourses({ courses, categories, fetchAdminData }) {
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newSubCategory, setNewSubCategory] = useState('');
  const [newFee, setNewFee] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPurchasedDesc, setNewPurchasedDesc] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVisibility, setNewVisibility] = useState('public');

  const [featuresList, setFeaturesList] = useState([]);
  const [featureBulkInput, setFeatureBulkInput] = useState('');
  const [editingFeatureIndex, setEditingFeatureIndex] = useState(null);
  const [editingFeatureValue, setEditingFeatureValue] = useState('');

  // 🌟 Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState('');

  const selectedCategoryObj = categories.find(c => c.name === newCategory);
  const availableSubcategories = selectedCategoryObj ? selectedCategoryObj.subCategories || [] : [];

  const handleAddBulkFeatures = () => {
    if (!featureBulkInput.trim()) return;
    const splitPoints = featureBulkInput.split(/[\n,]+/).map(item => item.trim().replace(/^["'“”]+|["'“”]+$/g, '')).filter(item => item.length > 0);
    setFeaturesList(prev => [...prev, ...splitPoints]);
    setFeatureBulkInput('');
  };

  const handleDeleteFeatureItem = (index) => setFeaturesList(prev => prev.filter((_, idx) => idx !== index));
  const handleStartEditFeature = (index, value) => { setEditingFeatureIndex(index); setEditingFeatureValue(value); };
  
  const handleSaveEditFeature = (index) => {
    if (!editingFeatureValue.trim()) return;
    const updated = [...featuresList]; 
    updated[index] = editingFeatureValue.trim();
    setFeaturesList(updated); 
    setEditingFeatureIndex(null); 
    setEditingFeatureValue('');
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      const encryptedPurchasedData = encryptContent(newPurchasedDesc);

      const coursePayload = { 
        title: newTitle, 
        courseCategoryName: newCategory, 
        subCategory: newSubCategory, 
        fee: Number(newFee) || 0, 
        description: newDesc, 
        purchasedContent: encryptedPurchasedData,
        youtubeVideoUrl: newVideoUrl, 
        features: featuresList, 
        visibility: newVisibility 
      };

      if (editingCourseId) {
        await updateDoc(doc(db, 'courses', editingCourseId), coursePayload);
        alert('Course updated successfully!'); 
        setEditingCourseId(null);
      } else {
        await addDoc(collection(db, 'courses'), { ...coursePayload, createdAt: new Date() });
        alert('New Course saved successfully!');
      }

      resetForm();
      if (fetchAdminData) fetchAdminData();
    } catch (err) { 
      console.error('Error saving course:', err); 
      alert('Error saving course: ' + err.message);
    }
  };

  const handleEditCourseClick = (course) => {
    setEditingCourseId(course.id); 
    setNewTitle(course.title || ''); 
    setNewCategory(course.courseCategoryName || ''); 
    setNewSubCategory(course.subCategory || ''); 
    setNewFee(course.fee || ''); 
    setNewDesc(course.description || ''); 
    
    const rawEncrypted = course.purchasedContent || course.purchased_content || '';
    const decryptedText = decryptContent(rawEncrypted);
    setNewPurchasedDesc(decryptedText); 

    setNewVideoUrl(course.youtubeVideoUrl || ''); 
    setNewVisibility(course.visibility || 'public'); 
    setFeaturesList(Array.isArray(course.features) ? course.features : []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCourse = async (id) => {
    if (window.confirm('Delete this course?')) { 
      await deleteDoc(doc(db, 'courses', id)); 
      if (fetchAdminData) fetchAdminData(); 
    }
  };

  const handleShareCourseLink = (courseId) => {
    const courseUrl = `${window.location.origin}/course/${courseId}`;
    navigator.clipboard.writeText(courseUrl); 
    alert(`Link Copied!\n${courseUrl}`);
  };

  const resetForm = () => {
    setNewTitle(''); 
    setNewCategory(''); 
    setNewSubCategory(''); 
    setNewFee(''); 
    setNewDesc(''); 
    setNewPurchasedDesc(''); 
    setNewVideoUrl(''); 
    setNewVisibility('public'); 
    setFeaturesList([]);
  };

  // 🌟 Filter, Search and Sort Logic
  const filteredAndSortedCourses = courses
    .filter(course => {
      const matchesSearch = course.title?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCatFilter ? course.courseCategoryName === selectedCatFilter : true;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      const feeA = Number(a.fee) || 0;
      const feeB = Number(b.fee) || 0;
      if (priceFilter === 'low-to-high') {
        return feeA - feeB;
      } else if (priceFilter === 'high-to-low') {
        return feeB - feeA;
      }
      return 0;
    });

  return (
    <section className="admin-section active">
      <div className="admin-card panel course-panel">
        <h3>{editingCourseId ? '✏️ Edit Existing Course & Features' : '➕ Add New Course & Features'}</h3>

        <form onSubmit={handleSaveCourse} className="admin-form-grid">
          <div className="field">
            <label>Course Title</label>
            <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required placeholder="e.g. Maha Mrityunjaya Sadhna" />
          </div>

          <div className="field">
            <label>Select Category</label>
            <select value={newCategory} onChange={(e) => { setNewCategory(e.target.value); setNewSubCategory(''); }} required>
              <option value="">-- Choose Category --</option>
              {categories.map((cat) => (<option key={cat.id} value={cat.name}>{cat.name}</option>))}
            </select>
          </div>

          <div className="field">
            <label>Select Subcategory</label>
            <select value={newSubCategory} onChange={(e) => setNewSubCategory(e.target.value)} required disabled={!newCategory}>
              <option value="">-- Choose Subcategory --</option>
              {availableSubcategories.map((sub, idx) => (<option key={idx} value={sub}>{sub}</option>))}
            </select>
          </div>

          <div className="field">
            <label>Fee (₹ / 0 for Free)</label>
            <input type="number" value={newFee} onChange={(e) => setNewFee(e.target.value)} placeholder="0" />
          </div>

          <div className="field full">
            <label>Course Visibility</label>
            <select value={newVisibility} onChange={(e) => setNewVisibility(e.target.value)} required className={`visibility-${newVisibility}`}>
              <option value="public">🌍 Public (Visible Everywhere)</option>
              <option value="unlisted">🔗 Unlisted (Visible via Link Only)</option>
              <option value="private">🔒 Private (Hidden)</option>
            </select>
          </div>

          <div className="field full">
            <label>YouTube Video URL</label>
            <input type="text" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
          </div>

          {/* Features Manager */}
          <div className="field full features-manager-box">
            <label><i className="fa-solid fa-list-check"></i> Manage Course Features / Steps Array</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
              <textarea placeholder='Paste points here (comma or newline separated)' value={featureBulkInput} onChange={(e) => setFeatureBulkInput(e.target.value)} />
              <button type="button" onClick={handleAddBulkFeatures} className="btn-add-points">+ Add Points</button>
            </div>

            <div className="features-list-container">
              {featuresList.map((feat, index) => (
                <div key={index} className="feature-item-row">
                  <span className="feature-index">{index + 1}.</span>
                  {editingFeatureIndex === index ? (
                    <>
                      <input type="text" value={editingFeatureValue} onChange={(e) => setEditingFeatureValue(e.target.value)} />
                      <button type="button" onClick={() => handleSaveEditFeature(index)} className="btn-save">Save</button>
                      <button type="button" onClick={() => setEditingFeatureIndex(null)} className="btn-cancel">Cancel</button>
                    </>
                  ) : (
                    <>
                      <span className="feature-text">"{feat}"</span>
                      <button type="button" onClick={() => handleStartEditFeature(index, feat)} className="btn-edit"><i className="fa-solid fa-pen"></i> Edit</button>
                      <button type="button" onClick={() => handleDeleteFeatureItem(index)} className="btn-delete"><i className="fa-solid fa-trash"></i> Delete</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="field full">
            <label>Detailed Description & Formatting (Public Preview)</label>
            <div className="quill-editor-wrapper">
              <ReactQuill theme="snow" value={newDesc} onChange={setNewDesc} modules={quillModules} formats={quillFormats} placeholder="Rich text formatting for preview..." />
            </div>
          </div>

          <div className="field full" style={{ background: '#f0fdf4', padding: '15px', borderRadius: '8px', border: '1px dashed #22c55e' }}>
            <label style={{ color: '#15803d', fontWeight: 'bold' }}>
              🔒 Purchased Exclusive Content (Will be Encrypted in DB)
            </label>
            <div className="quill-editor-wrapper" style={{ marginTop: '8px' }}>
              <ReactQuill 
                theme="snow" 
                value={newPurchasedDesc} 
                onChange={setNewPurchasedDesc} 
                modules={quillModules} 
                formats={quillFormats} 
                placeholder="Enter secret/exclusive content available only after purchase..." 
              />
            </div>
          </div>

          <div className="form-actions full">
            <button type="submit" className="admin-btn admin-btn-primary">
              <i className={`fa-solid ${editingCourseId ? 'fa-pen-to-square' : 'fa-plus'}`}></i>
              {editingCourseId ? 'Update Course & Features' : 'Save Course & Features'}
            </button>
            {editingCourseId && (
              <button 
                type="button" 
                className="admin-btn admin-btn-line" 
                onClick={() => { 
                  setEditingCourseId(null); 
                  resetForm();
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div style={{ marginTop: '25px', marginBottom: '15px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <h3 className="section-subtitle" style={{ margin: 0 }}>Existing Courses ({filteredAndSortedCourses.length}/{courses.length})</h3>
        </div>

        {/* 🌟 Filters & Search Bar Section */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', background: '#fff', padding: '12px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          
          {/* Search Box */}
          <input 
            type="text" 
            placeholder="🔍 Search course by title..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ flex: '1', minWidth: '200px', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc' }}
          />

          {/* Category Filter Dropdown */}
          <select 
            value={selectedCatFilter}
            onChange={(e) => setSelectedCatFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc', background: '#fff', minWidth: '150px' }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>{cat.name}</option>
            ))}
          </select>

          {/* Price Sort Dropdown */}
          <select 
            value={priceFilter} 
            onChange={(e) => setPriceFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc', background: '#fff', minWidth: '150px' }}
          >
            <option value="">Sort: Default</option>
            <option value="low-to-high">Price: Low to High (₹)</option>
            <option value="high-to-low">Price: High to Low (₹)</option>
          </select>

        </div>
      </div>
     
      <div className="courses-grid" style={{ marginTop: '15px' }}>
        {filteredAndSortedCourses.length > 0 ? (
          filteredAndSortedCourses.map(course => {
            return (
              <div key={course.id} className="course-card" style={{ position: 'relative' }}>
                <div className="course-thumb">
                  <img src={course.imageUrl} alt={course.title} />
                  <span className="course-fee-badge">{course.fee ? `₹${course.fee}` : 'Free'}</span>
                  <span className={`course-vis-badge ${course.visibility || 'public'}`}>{course.visibility || 'public'}</span>
                </div>

                <div className="course-card-body">
                  <div className="course-tags">
                    <span className="tag-cat">{course.courseCategoryName}</span>
                    <span className="tag-sub">{course.subCategory}</span>
                  </div>
                  <h4>{course.title}</h4>
                  <div className="course-features-count"><i className="fa-solid fa-list-check"></i> {course.features ? course.features.length : 0} Features Array Items</div>
                  
                  <p>{course.description ? course.description.replace(/<[^>]*>?/gm, '') : 'No description provided.'}</p>
                  
                  <div className="course-card-actions" style={{ marginTop: '15px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleEditCourseClick(course)} className="btn-card-edit"><i className="fa-solid fa-pen"></i> Edit</button>
                      <button onClick={() => handleDeleteCourse(course.id)} className="btn-card-delete"><i className="fa-solid fa-trash"></i> Delete</button>
                    </div>
                    {(course.visibility === 'public' || course.visibility === 'unlisted') && (
                      <button onClick={() => handleShareCourseLink(course.id)} className="btn-card-share"><i className="fa-solid fa-share-nodes"></i> Copy Share Link</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <p style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '30px', color: '#666' }}>No courses found matching your filter criteria.</p>
        )}
      </div>
    </section>
  );
}

export default AddCourses;