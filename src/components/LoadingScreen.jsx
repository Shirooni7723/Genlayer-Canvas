import React, { useState, useEffect } from 'react';

function LoadingScreen({ onComplete, children }) {
  const [percentage, setPercentage] = useState(0);
  const [isClipping, setIsClipping] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    const duration = 2000;
    const startTime = Date.now();

    const animatePercentage = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const currentPercentage = Math.round(progress * 100);

      setPercentage(currentPercentage);

      if (progress < 1) {
        requestAnimationFrame(animatePercentage);
      } else {
        setTimeout(() => {
          setIsClipping(true);
          setTimeout(() => {
            setShowContent(true);
            onComplete?.();
          }, 400);
        }, 100);
      }
    };

    requestAnimationFrame(animatePercentage);
  }, [onComplete]);

  return (
    <>
      {/* Loading Overlay */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 11,
          backgroundColor: '#ffffff',
          clipPath: isClipping ? 'inset(0 0 100% 0)' : 'inset(0 0 0% 0)',
          pointerEvents: isClipping ? 'none' : 'auto',
          transition: 'clip-path 0.4s ease-in-out',
        }}
      >
        {/* Percentage Counter */}
        <div
          style={{
            position: 'absolute',
            right: 'clamp(1rem, 2vw, 3rem)',
            bottom: 'clamp(1rem, 2vw, 3rem)',
            fontSize: 'clamp(3rem, 8vw, 12rem)',
            fontWeight: 700,
            color: '#000000',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            lineHeight: 1,
          }}
        >
          {percentage}%
        </div>
      </div>

      {/* Page Content */}
      <div
        style={{
          opacity: showContent ? 1 : 0,
          transform: showContent ? 'translateY(0)' : 'translateY(100px)',
          transition: 'opacity 0.6s ease-out, transform 0.6s ease-out',
        }}
      >
        {children}
      </div>
    </>
  );
}

export default LoadingScreen;
