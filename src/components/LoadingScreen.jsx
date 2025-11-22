// src/components/LoadingScreen.jsx
import React, { useState, useEffect } from 'react';

function LoadingScreen({ onLoadComplete }) {
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    // Simulate loading with smooth progress
    const duration = 2000; // 2 seconds
    const intervalTime = 20; // Update every 20ms
    const increment = 100 / (duration / intervalTime);
    
    const interval = setInterval(() => {
      setProgress((prev) => {
        const newProgress = prev + increment;
        if (newProgress >= 100) {
          clearInterval(interval);
          setIsComplete(true);
          // Wait for animation to complete before calling callback
          setTimeout(() => {
            onLoadComplete?.();
          }, 500);
          return 100;
        }
        return newProgress;
      });
    }, intervalTime);

    return () => clearInterval(interval);
  }, [onLoadComplete]);

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-500 ${
        isComplete ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-8">
        {/* Logo/Title */}
        <div className="text-center flex flex-col items-center gap-4">
          {/* Add your logo here */}
          <img src="/logo.png" alt="Gensyn Logo" className="w-16 h-16 object-contain" />
          <h1 className="text-4xl font-bold tracking-wider" style={{ color: '#fad7d1' }}>
            GENSYN CANVAS
          </h1>
        </div>

        {/* Loading Bar Container */}
        <div className="relative w-[400px] h-2 bg-gray-800 rounded-full overflow-hidden">
          {/* White loading bar */}
          <div
            className="absolute top-0 left-0 h-full bg-white transition-all duration-200 ease-out rounded-full"
            style={{
              width: `${progress}%`,
              boxShadow: '0 0 20px rgba(255, 255, 255, 0.5)'
            }}
          >
            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-shimmer"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;
