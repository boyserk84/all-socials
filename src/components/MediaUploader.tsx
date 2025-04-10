'use client';

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { X, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface MediaUploaderProps {
  onMediaSelect: (files: File[]) => void;
  onMediaRemove: (index: number) => void;
  selectedFiles: File[];
  maxFiles?: number;
  uploadProgress?: { [key: string]: number };
  uploadError?: string;
}

export function MediaUploader({
  onMediaSelect,
  onMediaRemove,
  selectedFiles,
  maxFiles = 4,
  uploadProgress = {},
  uploadError
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  const validateFile = (file: File) => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (!isImage && !isVideo) {
      return 'Only images and videos are allowed';
    }
    
    if (isImage && file.size > 1 * 1024 * 1024) {
      return `Image size must be less than 1MB. File "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(2)}MB`;
    }
    
    if (isVideo && file.size > 50 * 1024 * 1024) {
      return `Video size must be less than 50MB. File "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(2)}MB`;
    }
    
    return '';
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    processFiles(files);
  };

  const processFiles = async (files: File[]) => {
    setValidationError('');
    
    if (files.length + selectedFiles.length > maxFiles) {
      setValidationError(`You can only upload up to ${maxFiles} files`);
      return;
    }

    const validFiles: File[] = [];
    
    for (const file of files) {
      const error = validateFile(file);
      if (error) {
        setValidationError(error);
        return;
      }
      validFiles.push(file);
    }

    // Create preview URLs for the new files
    validFiles.forEach(file => {
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => [...prev, url]);
    });

    onMediaSelect(validFiles);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
    onMediaRemove(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  return (
    <div 
      className="w-full space-y-4"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div 
        className={`flex flex-col items-center gap-4 p-6 border-2 border-dashed rounded-lg transition-colors ${
          isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
        }`}
      >
        {(validationError || uploadError) && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {validationError || uploadError}
            </AlertDescription>
          </Alert>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={selectedFiles.length >= maxFiles}
          className="w-full sm:w-auto"
        >
          {selectedFiles.length >= maxFiles ? 'Max files reached' : 'Add Media'}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          multiple
          className="hidden"
        />
        <p className="text-sm text-gray-500 text-center">
          {selectedFiles.length}/{maxFiles} files selected
          <br />
          <span className="text-xs">
            Drag and drop files here or click to select. 
            Images must be under 1MB, videos under 50MB.
          </span>
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {selectedFiles.map((file, index) => (
            <div key={index} className="relative group">
              <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 relative">
                {file.type.startsWith('image/') ? (
                  <img
                    src={previewUrls[index]}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <video
                    src={previewUrls[index]}
                    className="w-full h-full object-cover"
                    controls
                  />
                )}
                {uploadProgress[file.name] !== undefined && uploadProgress[file.name] < 100 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full border-4 border-white border-t-transparent animate-spin">
                      <span className="sr-only">Uploading...</span>
                    </div>
                    <div className="absolute text-white font-bold">
                      {Math.round(uploadProgress[file.name])}%
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() => removeFile(index)}
                className="absolute top-2 right-2 p-1 rounded-full bg-white/80 hover:bg-white shadow-sm"
                title="Remove media"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="mt-1 text-xs text-gray-500 truncate">
                {file.name}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
