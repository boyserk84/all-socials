import { NextApiRequest, NextApiResponse } from 'next';
import { TwitterApi } from 'twitter-api-v2';
import formidable from 'formidable';
import fs from 'fs';

export const config = {
  api: {
    bodyParser: false,
  },
};

// Initialize the Twitter client with credentials from environment variables
const client = new TwitterApi({
  appKey: process.env.TWITTER_API_KEY!,
  appSecret: process.env.TWITTER_API_SECRET!,
  accessToken: process.env.TWITTER_ACCESS_TOKEN!,
  accessSecret: process.env.TWITTER_ACCESS_SECRET!,
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Parse form data
    const form = formidable();
    const [fields, files] = await new Promise<[formidable.Fields, formidable.Files]>((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        resolve([fields, files]);
      });
    });

    const content = Array.isArray(fields.content) ? fields.content[0] : fields.content as string;
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    let mediaIds: string[] = [];
    
    // Handle media files
    const mediaFiles = Object.entries(files).reduce<formidable.File[]>((acc, [_, file]) => {
      if (Array.isArray(file)) {
        acc.push(...file);
      } else if (file) {
        acc.push(file);
      }
      return acc;
    }, []);

    console.log(`Processing ${mediaFiles.length} media files`);

    if (mediaFiles.length > 0) {
      for (const file of mediaFiles) {
        try {
          // Read the file
          const mediaBuffer = await fs.promises.readFile(file.filepath);
          
          // Upload to Twitter
          const mediaId = await client.v1.uploadMedia(mediaBuffer, {
            mimeType: file.mimetype || undefined,
          });
          
          mediaIds.push(mediaId);
          console.log(`Uploaded media file ${file.originalFilename}, got media ID: ${mediaId}`);
          
          // Clean up
          await fs.promises.unlink(file.filepath);
        } catch (error) {
          console.error(`Error uploading media file ${file.originalFilename}:`, error);
        }
      }
    }

    // Create tweet with media
    const tweetData = {
      text: content,
    };

    if (mediaIds.length > 0) {
      // Use the correct media attachment format for Twitter API v2
      tweetData['media'] = {
        'media_ids': mediaIds
      };
    }

    console.log('Tweet payload:', JSON.stringify(tweetData, null, 2));
    const tweet = await client.v2.tweet(tweetData);

    return res.status(200).json({
      success: true,
      data: tweet,
    });
  } catch (error: any) {
    console.error('Error posting to Twitter:', error);
    
    // Extract detailed error information
    const errorDetails = {
      message: error.message,
      code: error.code,
      data: error.data,
    };
    
    return res.status(500).json({
      success: false,
      error: 'Failed to post to Twitter',
      details: errorDetails,
    });
  }
}
