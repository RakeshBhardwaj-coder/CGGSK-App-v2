// src/utils/encryptionHelper.js

// 1. Encrypt karne ke liye (Firebase mein save karne se pehle)
export const encryptContent = (plainText) => {
  if (!plainText) return '';
  try {
    return btoa(encodeURIComponent(plainText));
  } catch (error) {
    console.error("Encryption error:", error);
    return plainText;
  }
};

// 2. Decode / Decrypt karne ke liye (User ko dikhane ya read karne ke liye)
export const decryptContent = (encodedText) => {
  if (!encodedText) return '';
  
  // Agar input string ek valid base64 lagti hai ya decode ho sakti hai
  try {
    // atob karke dekhte hain ki base64 error toh nahi de raha
    const decodedBinary = atob(encodedText);
    return decodeURIComponent(decodedBinary);
  } catch (error) {
    // Agar atob ya decodeURIComponent fail hota hai, iska matlab data ya toh 
    // pehle se plain text hai ya format match nahi ho raha. 
    // Aise mein app crash hone ki bajaye fallback ke roop mein original text return ho jayega.
    return encodedText;
  }
};