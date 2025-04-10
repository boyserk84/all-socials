import { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface UploadError {
  message: string;
  file?: string;
  code?: string;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const uploadDir = path.join(process.cwd(), 'tmp', 'uploads');
    
    // Ensure upload directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const form = formidable({
      multiples: true,
      uploadDir,
      keepExtensions: true,
      maxFileSize: 50 * 1024 * 1024, // 50MB max file size
      filter: (part) => {
        if (!part.mimetype?.includes('image/') && !part.mimetype?.includes('video/')) {
          throw new Error(`Invalid file type: ${part.originalFilename}. Only images and videos are allowed.`);
        }
        return true;
      },
      filename: (name, ext, part) => {
        // Generate a unique filename to prevent collisions
        return `${Date.now()}-${part.originalFilename}`;
      }
    });

    const [fields, files] = await new Promise<[formidable.Fields, formidable.Files]>((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) {
          if (err.message.includes('maxFileSize')) {
            reject({ message: 'File size exceeds 50MB limit', code: 'MAX_SIZE_EXCEEDED' });
          } else if (err.message.includes('Invalid file type')) {
            reject({ message: err.message, code: 'INVALID_FILE_TYPE' });
          } else {
            reject(err);
          }
        }
        resolve([fields, files]);
      });
    });

    // Process the uploaded files
    const processedFiles = Array.isArray(files.media) 
      ? files.media 
      : files.media ? [files.media] : [];

    // Validate video duration if needed
    for (const file of processedFiles) {
      if (file.mimetype?.includes('video/')) {
        // You would need a video processing library like ffmpeg to check duration
        // For now, we'll just check the file size as a proxy
        if (file.size > 50 * 1024 * 1024) {
          throw {
            message: 'Video file is too large. Maximum size is 50MB.',
            file: file.originalFilename,
            code: 'VIDEO_TOO_LARGE'
          };
        }
      }
    }

    const fileResults = processedFiles.map((file) => ({
      name: file.originalFilename,
      path: file.filepath,
      size: file.size,
      type: file.mimetype
    }));

    // Clean up old files
    const cleanupOldFiles = async () => {
      const files = await fs.promises.readdir(uploadDir);
      const now = Date.now();
      for (const file of files) {
        const filePath = path.join(uploadDir, file);
        const stats = await fs.promises.stat(filePath);
        // Remove files older than 24 hours
        if (now - stats.mtimeMs > 24 * 60 * 60 * 1000) {
          await fs.promises.unlink(filePath);
        }
      }
    };
    
    // Run cleanup in the background
    cleanupOldFiles().catch(console.error);

    res.status(200).json({ 
      success: true, 
      files: fileResults
    });
  } catch (error) {
    console.error('Error processing upload:', error);
    
    const uploadError = error as UploadError;
    const statusCode = uploadError.code === 'MAX_SIZE_EXCEEDED' || uploadError.code === 'VIDEO_TOO_LARGE' 
      ? 413 // Payload Too Large
      : uploadError.code === 'INVALID_FILE_TYPE' 
      ? 415 // Unsupported Media Type
      : 500;

    res.status(statusCode).json({ 
      error: uploadError.message || 'Failed to process upload',
      code: uploadError.code,
      file: uploadError.file
    });
  }
}
