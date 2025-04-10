# **Product Requirements Document (PRD)**

## **1. Overview**

The objective is to enhance the existing application by adding the ability for users to attach media (images and videos) to their posts. This feature will allow users to include media files when posting to **Twitter (X)** and **Bluesky** simultaneously. The implementation will consider each platform's API requirements and limitations.

**Note:** The implementation for Threads is excluded due to the requirement of public URLs for media, which adds unnecessary complexity. However, the backend files for Threads will be retained, but the frontend will no longer include Threads functionality.

---

## **2. Objectives**

- Enable users to attach images and videos to their posts using the app.
- Implement media upload functionality for Twitter and Bluesky.
- Ensure compliance with each platform's API requirements and limitations.
- Provide feedback to users on the status of media uploads and posts.
- Update the app's UI to support media attachment and preview, excluding Threads.

---

## **3. Tech Stack**

- **Frontend Framework:** Next.js
- **Server Runtime:** Node.js 18
- **UI Components:** shadcn UI library
- **Rich Text Editor:** Quill
- **APIs:**
  - **Twitter API:** Using OAuth 1.0a for media upload and tweet creation.
  - **Bluesky API:** Using `@atproto/api` package for media upload and post creation.
- **Styling:** Tailwind CSS
- **Utilities:** ESLint, Prettier, TypeScript
- **Additional Libraries:**
  - `formidable` for handling file uploads on the server.
  - `axios` for making HTTP requests.
  - `fs` and `path` modules for file system operations.

---

## **4. Features**

1. **Media Attachment UI:**
   - Users can upload images and videos via the app's interface.
   - Preview of selected media before posting.

2. **Media Upload Functionality:**
   - Upload media to Twitter and Bluesky according to each platform's API requirements.
   - Handle platform-specific limitations (e.g., file size, formats).

3. **Posting with Media:**
   - Include media attachments when posting content to both platforms.
   - Ensure synchronization of media and text content in the post.

4. **Feedback and Error Handling:**
   - Display progress indicators during media upload.
   - Provide success or error messages for each platform after posting.

---

## **5. Implementation Plan**

### **Step 1: Update Project Dependencies and File Structure**

**Objective:** Prepare the project for handling file uploads and media processing.

**Tasks:**

- Install necessary packages:

  ```bash
  npm install formidable axios
  ```

- Update the file structure to include components and APIs for media handling (see Final File Structure section).

**Implementation Details:**

- `formidable` will handle file uploads on the server.
- `axios` will be used for making HTTP requests to APIs that require media uploads.

---

### **Step 2: Update the UI to Support Media Attachment**

**Objective:** Modify the frontend to allow users to select and preview media files.

**Tasks:**

- Add a media upload component (`MediaUploader.tsx`) to allow users to select images and videos.
- Update the `Editor` component to include the `MediaUploader`.
- Remove Threads-related UI components from the frontend.

**Implementation Details:**

- Use HTML `<input type="file">` for file selection.
- Support multiple file selection if required.
- Display thumbnails or previews of selected media files.
- Validate media file types (e.g., accept only images and videos).

**Example `MediaUploader.tsx`:**

```tsx
import React, { useState } from 'react';

const MediaUploader = ({ onMediaSelect }) => {
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setMediaFiles(files);
    onMediaSelect(files);
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleMediaChange}
      />
      <div className="media-preview">
        {mediaFiles.map((file, index) => (
          <div key={index} className="media-item">
            <p>{file.name}</p>
            {/* Optionally display image/video previews */}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MediaUploader;
```

---

### **Step 3: Handle Media Uploads on the Server**

**Objective:** Implement server-side handling of media files uploaded from the frontend.

**Tasks:**

- Create an API route (`/api/uploadMedia`) to handle media file uploads.
- Use `formidable` to parse incoming form data and files.
- Store uploaded media temporarily on the server for processing.

**Implementation Details:**

- Configure `formidable` to handle multipart/form-data requests.
- Save files to a temporary directory (e.g., `/tmp/uploads`).
- Ensure proper cleanup of temporary files after processing.

**Example `uploadMedia.ts`:**

```typescript
// src/pages/api/uploadMedia.ts
import { NextApiRequest, NextApiResponse } from 'next';
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';

// Disable default body parser
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function uploadMedia(req: NextApiRequest, res: NextApiResponse) {
  const form = formidable({ multiples: true, uploadDir: '/tmp/uploads', keepExtensions: true });

  form.parse(req, (err, fields, files) => {
    if (err) {
      console.error('Media upload error:', err);
      res.status(500).json({ success: false, error: err.message });
      return;
    }

    // Process uploaded files
    // Return file paths or identifiers to the frontend
    res.status(200).json({ success: true, files });
  });
}
```

---

### **Step 4: Integrate Media Uploads with Each Platform**

#### **Twitter Integration**

**Objective:** Implement media upload and posting functionality for Twitter.

**Tasks:**

- Use Twitter's media upload API to upload media files.
- Update `postToTwitter.ts` to handle media IDs when creating tweets.

**Implementation Details:**

- Use the `twitter-api-v2` package or `got` with OAuth 1.0a for authentication.
- Implement media upload via the `POST media/upload` endpoint.
- Include `media_ids` parameter when creating a tweet.

**Example `postToTwitter.ts`:**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { TwitterApi } from 'twitter-api-v2';
import fs from 'fs';

export default async function postToTwitter(req: NextApiRequest, res: NextApiResponse) {
  const { content, mediaPaths } = req.body;

  const client = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY!,
    appSecret: process.env.TWITTER_API_SECRET!,
    accessToken: process.env.TWITTER_ACCESS_TOKEN!,
    accessSecret: process.env.TWITTER_ACCESS_SECRET!,
  });

  try {
    let mediaIds: string[] = [];

    // Upload media files to Twitter
    if (mediaPaths && mediaPaths.length > 0) {
      for (const mediaPath of mediaPaths) {
        const mediaData = fs.readFileSync(mediaPath);
        const mediaType = mediaPath.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg';
        const mediaId = await client.v1.uploadMedia(mediaData, { mimeType: mediaType });
        mediaIds.push(mediaId);
      }
    }

    // Post tweet with media
    const response = await client.v1.tweet(content, {
      media_ids: mediaIds,
    });

    res.status(200).json({ success: true, data: response });
  } catch (error: any) {
    console.error('Twitter API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
```

**Notes:**

- Twitter has media size limits and supported formats. Ensure compliance.
- For videos larger than 5MB, use chunked upload.

---

#### **Bluesky Integration**

**Objective:** Implement media upload and posting functionality for Bluesky.

**Tasks:**

- Use the `uploadBlob` method to upload media files.
- Update `postToBluesky.ts` to include media in the post record.

**Implementation Details:**

- Use `agent.uploadBlob(data, options)` to upload media.
- Include uploaded media in the `embed` field of the post record.

**Example `postToBluesky.ts`:**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { AtpAgent, RichText } from '@atproto/api';
import fs from 'fs';

export default async function postToBluesky(req: NextApiRequest, res: NextApiResponse) {
  const { content, mediaPaths } = req.body;

  const agent = new AtpAgent({ service: process.env.BLUESKY_SERVICE });

  try {
    await agent.login({
      identifier: process.env.BLUESKY_USERNAME!,
      password: process.env.BLUESKY_PASSWORD!,
    });

    const rt = new RichText({ text: content });
    await rt.detectFacets(agent);

    let images = [];
    for (const mediaPath of mediaPaths) {
      const mediaData = fs.readFileSync(mediaPath);
      const { data: blob } = await agent.uploadBlob(mediaData);
      images.push({ image: blob.blob });
    }

    const postRecord = {
      $type: 'app.bsky.feed.post',
      text: rt.text,
      facets: rt.facets,
      embed: {
        $type: 'app.bsky.embed.images',
        images,
      },
      createdAt: new Date().toISOString(),
    };

    const response = await agent.post(postRecord);
    res.status(200).json({ success: true, data: response });
  } catch (error: any) {
    console.error('Bluesky API Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}
```

---

### **Step 5: Update Frontend to Send Media Data**

**Objective:** Modify the frontend to send media data along with the content to the backend APIs.

**Tasks:**

- Update the `handlePost` function in `Editor.tsx` to include media file paths or data.
- Ensure that the media files are uploaded before sending the post requests.
- Remove Threads-related code from the frontend components.

**Implementation Details:**

- After the user selects media files, upload them via `/api/uploadMedia` and obtain identifiers or paths.
- Include these identifiers in the post requests to the backend APIs.

**Example `handlePost` Update:**

```tsx
const handlePost = async () => {
  if (charCount > 280) {
    alert('Character limit exceeded (280 characters).');
    return;
  }

  setPostingStatus({ twitter: 'loading', bluesky: 'loading' });

  // Upload media files
  const formData = new FormData();
  mediaFiles.forEach((file) => {
    formData.append('mediaFiles', file);
  });

  const uploadResponse = await fetch('/api/uploadMedia', {
    method: 'POST',
    body: formData,
  });
  const uploadResult = await uploadResponse.json();

  const mediaPaths = uploadResult.files.map((file: any) => file.path);

  const payload = {
    content,
    mediaPaths,
  };

  // Post to Twitter
  try {
    const twitterResponse = await fetch('/api/postToTwitter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const twitterResult = await twitterResponse.json();
    setPostingStatus((prev) => ({
      ...prev,
      twitter: twitterResult.success ? 'success' : 'error',
    }));
  } catch {
    setPostingStatus((prev) => ({ ...prev, twitter: 'error' }));
  }

  // Post to Bluesky
  try {
    const blueskyResponse = await fetch('/api/postToBluesky', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const blueskyResult = await blueskyResponse.json();
    setPostingStatus((prev) => ({
      ...prev,
      bluesky: blueskyResult.success ? 'success' : 'error',
    }));
  } catch {
    setPostingStatus((prev) => ({ ...prev, bluesky: 'error' }));
  }
};
```

### **Step 6: Implement Feedback and Error Handling**

**Objective:** Provide users with feedback on the status of media uploads and posts.

**Tasks:**

- Update the UI to display upload progress and statuses.
- Handle errors gracefully and inform the user.
- Remove any Threads-related feedback from the UI.

**Implementation Details:**

- Use state variables to track upload progress.
- Display loaders or progress bars during uploads.
- Show success or error messages after posting.

---

### **Step 8: Update Documentation**

**Objective:** Document the changes and update the PRD and any user documentation.

**Tasks:**

- Update the PRD with any changes made during implementation.
- Add comments and documentation in the code where necessary.
- Update the README.md with instructions on how to use the new feature.
- Indicate that Threads is currently not supported for media attachments.

---

## **6. Final File Structure**

```
.
├── README.md
├── components.json
├── instructions
│   ├── PRD.md
│   ├── blueskyapi_doc.md
│   ├── improvingUI.md
│   ├── quillapi_doc.md
│   ├── threadsapi_doc.md
│   └── xapi_doc.md
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.js
├── postcss.config.mjs
├── public
│   ├── Bluesky_Logo.svg
│   ├── Threads_(app)_logo.svg.png
│   └── twitter-x-logo-png-9.png
├── src
│   ├── app
│   │   ├── favicon.ico
│   │   ├── fonts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components
│   │   ├── Editor.tsx
│   │   ├── MediaUploader.tsx   // New component
│   │   └── ui
│   ├── lib
│   │   ├── api
│   │   │   ├── postToTwitter.ts
│   │   │   ├── postToBluesky.ts
│   │   │   ├── postToThreads.ts   // Retained but not used in frontend
│   │   │   └── uploadMedia.ts     // New API route
│   │   └── utils.ts
│   ├── pages
│   │   └── api
│   │       ├── postToTwitter.ts
│   │       ├── postToBluesky.ts
│   │       ├── postToThreads.ts   // Retained but not used in frontend
│   │       └── uploadMedia.ts     // New API route
│   └── styles
├── tailwind.config.js
├── tailwind.config.ts
└── tsconfig.json
```

---

## **7. Additional Implementation Details**

**X (Twitter) API:**

- **Images:** The maximum file size for an image is 5MB. 

- **Videos:** For standard users, the maximum file size for a video is 512MB, with a duration limit of 2 minutes and 20 seconds. Premium subscribers can upload videos up to 16GB in size and up to 4 hours in length. 

**Bluesky API:**

- **Images:** Each image can be up to 1MB in size. 

- **Videos:** Videos can be up to 60 seconds long, with a maximum file size of 50MB. Users are allowed to upload up to 25 videos or a total of 10GB of video per day. 

### **Frontend Adjustments**

- **Removing Threads:**
  - Remove any Threads-related buttons, icons, and options from the frontend.
  - Ensure that the user interface reflects only Twitter and Bluesky.

### **Security Considerations**

- **File Upload Security:**
  - Validate and sanitize uploaded files.
  - Protect against malicious files.
  - Limit file sizes and types.


### **Error Handling**

- **Graceful Failures:**
  - Inform users if media upload or posting fails.
  - Provide clear error messages.

- **Retry Mechanisms:**
  - Implement retries for transient errors.
