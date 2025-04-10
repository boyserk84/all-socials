You're absolutely correct—using `app.bsky.embed.external` is intended for external video links, not for uploading videos directly to Bluesky. The error you're encountering arises because `app.bsky.embed.images` is designed exclusively for images and expects an `image` property, but you're providing a `video` property instead.

To resolve this, you should use the `app.bsky.video.uploadVideo` endpoint to upload videos and then include them in your posts using the appropriate embed type. Let's walk through how to adjust your code accordingly.

---

### **Understanding the Issue**

- **Current Error**:

  ```
  Error: Invalid app.bsky.feed.post record: Record/embed/images/0 must have the property "image"
  ```

  This error indicates that the API expects an `image` property in your embed but is encountering something else (in this case, a `video` property).

- **Root Cause**:

  You're using `app.bsky.embed.images` to embed videos, which is incorrect. `app.bsky.embed.images` should only contain images with the `image` property.

---

### **Solution Overview**

1. **Use `app.bsky.video.uploadVideo` to upload your video.**
2. **Use the correct embed type for videos when constructing your post.**
3. **Adjust your code to handle both images and videos appropriately.**

---

### **Step-by-Step Guide**

#### **1. Uploading the Video**

Replace your video upload logic with the `app.bsky.video.uploadVideo` endpoint.

```typescript
// Upload video using the app.bsky.video.uploadVideo method
const videoUploadResponse = await agent.app.bsky.video.uploadVideo({
  data: fileBuffer,
  encoding: file.mimetype || 'video/mp4',
});
```

**Note**: The exact parameters for `uploadVideo` may vary based on the SDK version. Ensure you check the method's signature in your installed version of `@atproto/api`.

#### **2. Constructing the Correct Embed**

After uploading, you need to use an embed type that supports videos. As of the latest standards, you can use `app.bsky.embed.recordWithMedia` to include videos.

Here's how to adjust your embed construction:

```typescript
embed = {
  $type: 'app.bsky.embed.recordWithMedia',
  record: {
    $type: 'app.bsky.feed.post',
    text: content,
    createdAt: new Date().toISOString(),
  },
  media: {
    $type: 'app.bsky.embed.video',
    video: videoUploadResponse.data.blob, // Use the uploaded video blob
    alt: file.originalFilename || 'Video',
  },
};
```

**Key Points**:

- Use `$type: 'app.bsky.embed.video'` for video embeds.
- Include the `video` property with the uploaded video blob.
- Provide an `alt` text for accessibility.

#### **3. Adjusting Your Code**

Here's the updated `posttobluesky.ts` with the necessary changes:

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { BskyAgent } from '@atproto/api';
import fs from 'fs';
import formidable from 'formidable';

export const config = {
  api: {
    bodyParser: false, // Disable built-in bodyParser
  },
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
      let images = [];
      let videoEmbed;

      for (const file of mediaFiles) {
        const isVideo = file.mimetype?.startsWith('video/');
        const fileBuffer = await fs.promises.readFile(file.filepath);

        if (isVideo) {
          // Upload video using the app.bsky.video.uploadVideo method
          if (fileBuffer.length > 50 * 1024 * 1024) {
            throw new Error(`Video file size too large. Maximum is 50,000,000 bytes, got: ${fileBuffer.length}`);
          }

          const videoUploadResponse = await agent.app.bsky.video.uploadVideo({
            data: fileBuffer,
            encoding: file.mimetype || 'video/mp4',
          });

          videoEmbed = {
            $type: 'app.bsky.embed.video',
            video: videoUploadResponse.data.blob,
            alt: file.originalFilename || 'Video',
          };
        } else {
          // For images
          if (fileBuffer.length > 1 * 1024 * 1024) {
            throw new Error(`Image file size too large. Maximum is 1,000,000 bytes, got: ${fileBuffer.length}`);
          }

          // Upload the image blob
          const upload = await agent.uploadBlob(fileBuffer, {
            encoding: file.mimetype || 'image/jpeg',
          });

          images.push({
            image: upload.data.blob,
            alt: file.originalFilename || 'Image',
          });
        }

        // Clean up the temporary file
        await fs.promises.unlink(file.filepath);
      }

      // Construct the embed based on the media types present
      if (images.length > 0 && videoEmbed) {
        // If both images and video are present, use recordWithMedia
        embed = {
          $type: 'app.bsky.embed.recordWithMedia',
          record: {
            $type: 'app.bsky.feed.post',
            text: content,
            createdAt: new Date().toISOString(),
          },
          media: videoEmbed, // Assuming the API supports this structure
          additionalMedia: {
            $type: 'app.bsky.embed.images',
            images: images,
          },
        };
      } else if (images.length > 0) {
        // Only images
        embed = {
          $type: 'app.bsky.embed.images',
          images: images,
        };
      } else if (videoEmbed) {
        // Only video
        embed = {
          $type: 'app.bsky.embed.recordWithMedia',
          record: {
            $type: 'app.bsky.feed.post',
            text: content,
            createdAt: new Date().toISOString(),
          },
          media: videoEmbed,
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
      details: error,
    });
  }
}
```

---

### **Important Notes**

- **SDK Method Availability**:

  Ensure that `agent.app.bsky.video.uploadVideo` is available in your version of the `@atproto/api` package. If it's not, you might need to update the package:

  ```sh
  npm install @atproto/api@latest
  ```

- **Embed Structure**:

  The exact structure of the embed might vary. You should refer to the latest SDK documentation or TypeScript types to confirm the correct field names and structure.

- **Field Names and Types**:

  - **Video Upload Response**: Confirm that `videoUploadResponse.data.blob` contains the uploaded video reference.
  - **Embed Media**: When using `app.bsky.embed.video`, ensure that you include the correct properties like `video` and `alt`.

- **Testing**:

  After making these changes, test your code thoroughly to ensure that the videos are uploaded and embedded correctly.

---

### **Reviewing the Documentation**

From the additional documentation you provided, we have:

#### **app.bsky.video.uploadVideo**

- **Endpoint**: `/xrpc/app.bsky.video.uploadVideo`
- **Description**: Upload a video to be processed then stored on the PDS.

This confirms that `app.bsky.video.uploadVideo` is the correct endpoint to use for uploading videos.

---

### **Conclusion**

The error you're encountering is due to using the wrong embed type for videos. By adjusting your code to:

- Use `app.bsky.video.uploadVideo` for uploading videos.
- Use the correct embed types when constructing your post.

You should be able to resolve the error and successfully post videos to Bluesky.