import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase'; // Adjust this path based on where your firebase.js is located
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  arrayUnion, 
  arrayRemove 
} from 'firebase/firestore';
import './addCategories.css';

function AddCategories() {
  const [categories, setCategories] = useState([]);
  const [catName, setCatName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [subCategoryInputs, setSubCategoryInputs] = useState({});

  // 1. Fetch categories in real-time from Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'categories'), (snapshot) => {
      const catList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCategories(catList);
    });
    return () => unsubscribe();
  }, []);

  // 2. Save or update category name
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;

    try {
      if (editingCategoryId) {
        // Update existing category
        const catRef = doc(db, 'categories', editingCategoryId);
        await updateDoc(catRef, { name: catName });
        setEditingCategoryId(null);
      } else {
        // Add new category with an empty subcategories array
        await addDoc(collection(db, 'categories'), {
          name: catName,
          subCategories: []
        });
      }
      setCatName('');
    } catch (error) {
      console.error("Error saving category: ", error);
    }
  };

  // 3. Populate form for editing
  const handleEditCategoryClick = (cat) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
  };

  // 4. Delete category from Firestore
  const handleDeleteCategory = async (catId) => {
    if (window.confirm("Are you sure you want to delete this category?")) {
      try {
        await deleteDoc(doc(db, 'categories', catId));
      } catch (error) {
        console.error("Error deleting category: ", error);
      }
    }
  };

  // 5. Handle local input state change for subcategories
  const handleSubInputChange = (catId, value) => {
    setSubCategoryInputs(prev => ({ ...prev, [catId]: value }));
  };

  // 6. Add a single subcategory using Firestore arrayUnion
  const handleAddSingleSubCategory = async (catId) => {
    const subValue = subCategoryInputs[catId]?.trim();
    if (!subValue) return;

    try {
      const catRef = doc(db, 'categories', catId);
      await updateDoc(catRef, {
        subCategories: arrayUnion(subValue)
      });
      // Clear input for this specific category
      setSubCategoryInputs(prev => ({ ...prev, [catId]: '' }));
    } catch (error) {
      console.error("Error adding subcategory: ", error);
    }
  };

  // 7. Delete a single subcategory using Firestore arrayRemove
  const handleDeleteSingleSubCategory = async (catId, currentSubCategories, sIdx) => {
    const subToDelete = currentSubCategories[sIdx];
    try {
      const catRef = doc(db, 'categories', catId);
      await updateDoc(catRef, {
        subCategories: arrayRemove(subToDelete)
      });
    } catch (error) {
      console.error("Error deleting subcategory: ", error);
    }
  };

  return (
    <section className="admin-section active">
      <div className="admin-card panel category-form-card">
        <h3>{editingCategoryId ? '✏️ Edit Category Name' : '➕ Add New Category'}</h3>
        <form onSubmit={handleSaveCategory} className="category-input-group">
          <div className="field" style={{ flex: 1, margin: 0 }}>
            <label>Category Name</label>
            <input 
              type="text" 
              value={catName} 
              onChange={(e) => setCatName(e.target.value)} 
              required 
              placeholder="e.g. Vedic Sadhna" 
            />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" style={{ height: '42px', alignSelf: 'flex-end' }}>
            {editingCategoryId ? 'Update Category' : 'Save Category'}
          </button>
          {editingCategoryId && (
            <button 
              type="button" 
              className="admin-btn admin-btn-line" 
              onClick={() => { setEditingCategoryId(null); setCatName(''); }} 
              style={{ height: '42px', alignSelf: 'flex-end' }}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      <h3 className="section-subtitle">Existing Categories ({categories.length})</h3>
      <div className="categories-list-wrapper">
        {categories.map((cat) => (
          <div key={cat.id} className="category-item-card">
            <div className="category-header-row">
              <h4>{cat.name}</h4>
              <div className="category-actions">
                <button onClick={() => handleEditCategoryClick(cat)} className="btn-cat-edit">Edit</button>
                <button onClick={() => handleDeleteCategory(cat.id)} className="btn-cat-delete">Delete</button>
              </div>
            </div>

            <div className="subcategories-box">
              <label>SUBCATEGORIES:</label>
              <div className="subcategories-tags">
                {cat.subCategories && cat.subCategories.length > 0 ? (
                  cat.subCategories.map((sub, sIdx) => (
                    <span key={sIdx} className="sub-tag">
                      {sub}
                      <button type="button" onClick={() => handleDeleteSingleSubCategory(cat.id, cat.subCategories, sIdx)}>✕</button>
                    </span>
                  ))
                ) : (
                  <span className="no-subs">No subcategories added yet.</span>
                )}
              </div>

              <div className="add-sub-row">
                <input
                  type="text"
                  placeholder="Add subcategory..."
                  value={subCategoryInputs[cat.id] || ''}
                  onChange={(e) => handleSubInputChange(cat.id, e.target.value)}
                />
                <button type="button" onClick={() => handleAddSingleSubCategory(cat.id)}>+ Add</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AddCategories;