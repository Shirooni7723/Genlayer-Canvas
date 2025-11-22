import React, { useState } from 'react';

function DocumentUpload({ onDocumentLoad }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const text = await file.text();
      onDocumentLoad(text, file.name);
    } catch (error) {
      console.error('Error reading file:', error);
      alert('Error reading file. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="absolute top-4 left-4 z-50">
      <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 transition-colors">
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            Loading...
          </>
        ) : (
          <>
            📄 Upload Document
          </>
        )}
        <input
          type="file"
          accept=".txt,.md"
          onChange={handleFileUpload}
          className="hidden"
          disabled={isLoading}
        />
      </label>
    </div>
  );
}

export default DocumentUpload;