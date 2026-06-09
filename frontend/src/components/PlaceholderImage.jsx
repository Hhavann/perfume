/*
 * IMAGES REQUIRED FOR THIS COMPONENT:
 * None (This is a utility component)
 */
import React from 'react';

export default function PlaceholderImage({ filename, themeColor = '#1C1C1C', text = 'Image Needed', className = '', style = {} }) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-4 ${className}`}
      style={{
        backgroundColor: themeColor,
        color: '#FFFFFF',
        fontFamily: 'DM Sans, sans-serif',
        textAlign: 'center',
        border: '1px dashed rgba(255,255,255,0.3)',
        ...style
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, marginBottom: '8px' }}>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
      <span className="text-xs font-semibold tracking-widest uppercase mb-1" style={{ opacity: 0.8 }}>{text}</span>
      <span className="text-[10px]" style={{ opacity: 0.6 }}>{filename}</span>
    </div>
  );
}
