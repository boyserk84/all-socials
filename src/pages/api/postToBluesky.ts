import { NextApiRequest, NextApiResponse } from 'next';
import { BskyAgent } from '@atproto/api';
import fs from 'fs';
import formidable from 'formidable';

export const config = {
  api: {
    bodyParser: false // Disable built-in bodyParser
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    // Parse the multipart form data
    const form = formidable({
      maxFileSize: 50 * 1024 * 1024, // 50MB
      keepExtensions: true,
    });

    const [fields, files] = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        resolve([fields, files]);
      });
    });

    const content = fields.content?.[0] || '';
    const mediaFiles = Array.isArray(files.media) ? files.media : files.media ? [files.media] : [];

    if (!content) {
      return res.status(400).json({ success: false, error: 'Content is required' });
    }

    const agent = new BskyAgent({ service: process.env.BLUESKY_SERVICE });

    // Login to Bluesky
    await agent.login({
      identifier: process.env.BLUESKY_USERNAME!,
      password: process.env.BLUESKY_PASSWORD!,
    });

    let embed;
    
    // Handle media uploads if present
    if (mediaFiles.length > 0) {
      const uploadedMedia = [];
      
      for (const file of mediaFiles) {
        const isVideo = file.mimetype?.startsWith('video/');
        const fileBuffer = await fs.promises.readFile(file.filepath);

        if (isVideo) {
          // Currently, Bluesky doesn't support direct video uploads
          // We can only embed external video links (e.g., YouTube)
          throw new Error('Direct video uploads are not supported by Bluesky. Please use a video sharing platform link instead.');
        } else {
          // For images
          if (fileBuffer.length > 1000000) { // 1MB limit for images
            throw new Error(`Image file size too large. Maximum is 1,000,000 bytes, got: ${fileBuffer.length}`);
          }

          // Upload the image blob
          const upload = await agent.uploadBlob(fileBuffer, {
            encoding: file.mimetype || 'image/jpeg',
          });

          uploadedMedia.push({
            type: 'image',
            data: {
              image: upload.data.blob,
              alt: file.originalFilename || 'Image'
            }
          });
        }

        // Clean up the temporary file
        await fs.promises.unlink(file.filepath);
      }

      // Create images embed (up to 4 images)
      if (uploadedMedia.length > 4) {
        throw new Error('Maximum of 4 images allowed per post');
      }

      if (uploadedMedia.length > 0) {
        embed = {
          $type: 'app.bsky.embed.images',
          images: uploadedMedia.map(m => m.data)
        };
      }
    }

    // Create the post with media if present
    const response = await agent.post({
      text: content,
      embed: embed,
      createdAt: new Date().toISOString(),
    });

    res.status(200).json({ success: true, data: response });
  } catch (error: any) {
    console.error('Error posting to Bluesky:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to post to Bluesky',
      details: error 
    });
  }
}
