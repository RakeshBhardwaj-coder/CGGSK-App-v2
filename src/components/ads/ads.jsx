import React from 'react';
import './ads.css'; // Agar aapko styling alag se karni ho

function Ads({ type = 'horizontal', adSlot = '', adClient = '' }) {
  // Aap yahan banner type ke mutabiq styling ya layout adjust kar sakte hain
  const isVertical = type === 'vertical';

  return (
    <div className={`ad-wrapper ${isVertical ? 'vertical-ad-container' : 'horizontal-ad-container'}`}>
      <span className="ad-label">Advertisement</span>
      
      <div className="ad-content-box">
        {/* Real Google AdSense code yahan integrate kiya ja sakta hai */}
        {adSlot && adClient ? (
          <ins className="adsbygoogle"
               style={{ display: 'block' }}
               data-ad-client={adClient}
               data-ad-slot={adSlot}
               data-ad-format="auto"
               data-full-width-responsive="true"></ins>
        ) : (
          <div className="ad-placeholder">
            <span>📢 {isVertical ? 'Vertical Ad Space (300x250)' : 'Horizontal Ad Space (728x90)'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Ads;