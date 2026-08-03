import React, { useState } from 'react';
import { uploadFile } from '../../lib/supabase/storageService';

export function UploadButton({ onUpload }: { onUpload: (path: string) => void }) {
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const path = `${Date.now()}-${file.name}`;
      try {
        const uploadedPath = await uploadFile(path, file);
        if (uploadedPath) {
          onUpload(uploadedPath);
        }
      } catch (error) {
        console.error('Upload failed:', error);
        alert('Failed to upload file.');
      }
    }
  };

  return <input type="file" onChange={handleFileChange} />;
}

export function UploadPreview({ fileUrl }: { fileUrl: string }) {
  return <img src={fileUrl} alt="Uploaded preview" style={{ maxWidth: '100px', maxHeight: '100px' }} />;
}

export function UploadProgress({ progress }: { progress: number }) {
  return <div>Upload progress: {progress}%</div>;
}