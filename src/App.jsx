import React, { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import Canvas from './components/Canvas';
import LoadingScreen from './components/LoadingScreen';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [showCanvas, setShowCanvas] = useState(false);

  const handleLoadComplete = () => {
    setIsLoading(false);
    // Delay showing canvas slightly to ensure smooth transition
    setTimeout(() => setShowCanvas(true), 100);
  };

  return (
    <>
      {isLoading && <LoadingScreen onLoadComplete={handleLoadComplete} />}
      {showCanvas && (
        <div 
          className={`transition-opacity duration-700 ${
            isLoading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <ReactFlowProvider>
            <Canvas />
          </ReactFlowProvider>
        </div>
      )}
    </>
  );
}

export default App;