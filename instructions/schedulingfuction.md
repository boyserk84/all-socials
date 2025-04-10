# **Product Requirements Document (PRD)**

## **1. Overview**

The goal is to enhance the existing application by adding a scheduling feature that allows users to schedule posts to Twitter and Bluesky using their device's timezone. This feature will enable users to create posts with or without media attachments and schedule them for future publication on both platforms. The scheduling will be managed using Azure SQL for data storage and Azure Functions Timer Trigger for executing scheduled jobs.

**Note:** Authentication is not being implemented at this stage. For the prototype, we will hardcode some data in the database tables to simulate user data and social media accounts.

---

## **2. Objectives**

- **Scheduling Capability:** Allow users to schedule posts to Twitter and Bluesky.
- **Timezone Handling:** Utilize the user's device timezone for scheduling and display, ensuring accurate time conversions using `luxon`.
- **Database Integration:** Implement Azure SQL to store scheduled posts and related data.
- **Job Scheduler:** Use Azure Functions Timer Trigger to process and post scheduled content.
- **Media Support:** Maintain the ability to attach media to scheduled posts.
- **No Authentication:** Operate without user authentication, hardcoding necessary data for simulation.

---

## **3. Tech Stack**

- **Frontend Framework:** Next.js
- **Server Runtime:** Node.js 18
- **Database:** Azure SQL
- **Job Scheduler:** Azure Functions Timer Trigger
- **Timezone Management:** `luxon` library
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

1. **Scheduling UI:**
   - Users can select a future date and time to schedule their posts.
   - The scheduler uses the user's device timezone.
   - Display scheduled posts with their local time.

2. **Database Integration:**
   - Store scheduled posts, media, and status in Azure SQL.
   - Use predefined database schema for data consistency.

3. **Job Scheduler:**
   - Use Azure Functions Timer Trigger to check for due posts and publish them.
   - Operate scheduler in UTC for consistency.

4. **Media Attachment:**
   - Maintain existing functionality to attach media to posts.
   - Ensure media files are correctly associated with scheduled posts.

5. **Feedback and Error Handling:**
   - Display scheduled posts in the UI.
   - Provide success or error messages for scheduled postings.
   - Handle timezone conversions accurately.

---

## **5. Database Schema**

### **1. Users**

- **Purpose:** Store user information. For this prototype, data will be hardcoded.
- **Fields:**

  | Field         | Type         | Description                         |
  | ------------- | ------------ | ----------------------------------- |
  | id            | INT          | Primary Key                         |
  | name          | VARCHAR(255) | User's name                         |
  | email         | VARCHAR(255) | User's email                        |
  | timezone      | VARCHAR(50)  | User's timezone identifier (e.g., 'America/New_York') |
  | created_at    | DATETIME     | Record creation timestamp           |
  | updated_at    | DATETIME     | Record update timestamp             |

### **2. Platforms**

- **Purpose:** Define supported social media platforms.
- **Fields:**

  | Field | Type         | Description              |
  | ----- | ------------ | ------------------------ |
  | id    | INT          | Primary Key              |
  | name  | VARCHAR(50)  | Platform name ('Twitter', 'Bluesky') |

### **3. SocialMediaAccounts**

- **Purpose:** Store user's social media account credentials. For the prototype, data will be hardcoded.
- **Fields:**

  | Field          | Type         | Description                         |
  | -------------- | ------------ | ----------------------------------- |
  | id             | INT          | Primary Key                         |
  | user_id        | INT          | Foreign Key to Users                |
  | platform_id    | INT          | Foreign Key to Platforms            |
  | username       | VARCHAR(255) | Social media account username       |
  | access_token   | TEXT         | OAuth access token                  |
  | refresh_token  | TEXT         | OAuth refresh token (if applicable) |
  | token_expiry   | DATETIME     | Access token expiry time            |
  | created_at     | DATETIME     | Record creation timestamp           |
  | updated_at     | DATETIME     | Record update timestamp             |

### **4. ScheduledPosts**

- **Purpose:** Store scheduled posts.
- **Fields:**

  | Field                | Type         | Description                         |
  | -------------------- | ------------ | ----------------------------------- |
  | id                   | INT          | Primary Key                         |
  | user_id              | INT          | Foreign Key to Users                |
  | content              | TEXT         | Post content                        |
  | scheduled_time_utc   | DATETIME     | Scheduled time in UTC               |
  | scheduled_time_local | DATETIME     | Scheduled time in user's local timezone (optional) |
  | status               | VARCHAR(50)  | 'scheduled', 'posted', 'failed'     |
  | created_at           | DATETIME     | Record creation timestamp           |
  | updated_at           | DATETIME     | Record update timestamp             |

### **5. Media**

- **Purpose:** Store media files associated with posts.
- **Fields:**

  | Field       | Type         | Description                         |
  | ----------- | ------------ | ----------------------------------- |
  | id          | INT          | Primary Key                         |
  | user_id     | INT          | Foreign Key to Users                |
  | file_path   | VARCHAR(255) | Path to the media file              |
  | file_type   | VARCHAR(50)  | 'image', 'video'                    |
  | file_size   | INT          | Size of the file in bytes           |
  | created_at  | DATETIME     | Record creation timestamp           |
  | updated_at  | DATETIME     | Record update timestamp             |

### **6. PostMedia**

- **Purpose:** Link media files to scheduled posts.
- **Fields:**

  | Field    | Type | Description                         |
  | -------- | ---- | ----------------------------------- |
  | id       | INT  | Primary Key                         |
  | post_id  | INT  | Foreign Key to ScheduledPosts       |
  | media_id | INT  | Foreign Key to Media                |

### **7. PostPlatformStatuses**

- **Purpose:** Track the status of posts on each platform.
- **Fields:**

  | Field         | Type         | Description                         |
  | ------------- | ------------ | ----------------------------------- |
  | id            | INT          | Primary Key                         |
  | post_id       | INT          | Foreign Key to ScheduledPosts       |
  | platform_id   | INT          | Foreign Key to Platforms            |
  | status        | VARCHAR(50)  | 'scheduled', 'posted', 'failed'     |
  | error_message | TEXT         | Error message if posting failed     |
  | created_at    | DATETIME     | Record creation timestamp           |
  | updated_at    | DATETIME     | Record update timestamp             |

---

## **6. Implementation Plan**

### **Step 1: Set Up Azure SQL Database**

**Objective:** Initialize the database with the provided schema.

**Tasks:**

- Create the database and tables in Azure SQL according to the schema.
- Hardcode user data and social media account credentials for testing purposes.
- Ensure proper relationships and constraints are in place.

**Implementation Details:**

- Use SQL scripts or Azure Data Studio to create tables.
- Example SQL for creating `Users` table:

  ```sql
  CREATE TABLE Users (
    id INT PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255),
    timezone VARCHAR(50),
    created_at DATETIME,
    updated_at DATETIME
  );
  ```

- Insert hardcoded user:

  ```sql
  INSERT INTO Users (id, name, email, timezone, created_at, updated_at)
  VALUES (1, 'Test User', 'test@example.com', 'America/New_York', GETDATE(), GETDATE());
  ```

### **Step 2: Update Frontend to Include Scheduling UI**

**Objective:** Allow users to select a future date and time for scheduling posts.

**Tasks:**

- Add date and time picker components to the `Editor` component.
- Use `luxon` to manage and validate timezones.
- Ensure the selected time is in the user's local timezone.

**Implementation Details:**

- Install `luxon`:

  ```bash
  npm install luxon
  ```

- Update `Editor.tsx`:

  ```tsx
  import { DateTime } from 'luxon';
  import { useState } from 'react';

  const Editor = () => {
    const [scheduledTime, setScheduledTime] = useState<DateTime | null>(null);

    // ...

    return (
      <div>
        {/* Existing components */}
        <input
          type="datetime-local"
          onChange={(e) => {
            const dt = DateTime.fromISO(e.target.value);
            setScheduledTime(dt);
          }}
        />
        {/* ... */}
      </div>
    );
  };
  ```

- Ensure the datetime input supports local timezone.

### **Step 3: Update Backend API to Handle Scheduled Posts**

**Objective:** Modify the API routes to save scheduled posts to the database.

**Tasks:**

- Create a new API route `/api/schedulePost` to handle scheduled posts.
- Use `luxon` to convert scheduled time to UTC before saving.
- Save post content, scheduled time, media references, and status to the database.

**Implementation Details:**

- Create `schedulePost.ts`:

  ```typescript
  // src/pages/api/schedulePost.ts
  import { NextApiRequest, NextApiResponse } from 'next';
  import { DateTime } from 'luxon';
  import { Connection, Request } from 'tedious'; // For Azure SQL connection

  export default async function schedulePost(req: NextApiRequest, res: NextApiResponse) {
    const { content, scheduledTimeLocalISO, mediaIds } = req.body;

    // Convert scheduled time to UTC
    const scheduledTimeLocal = DateTime.fromISO(scheduledTimeLocalISO);
    const scheduledTimeUTC = scheduledTimeLocal.toUTC();

    // Save to database
    // Assuming user_id is 1 (hardcoded)
    const userId = 1;

    // Database connection and insertion logic
    // ...

    res.status(200).json({ success: true, message: 'Post scheduled successfully' });
  }
  ```

- Ensure proper error handling and validation.

### **Step 4: Modify Media Upload Flow to Associate Media with Scheduled Posts**

**Objective:** Link uploaded media files to scheduled posts.

**Tasks:**

- After uploading media, store media records in the `Media` table.
- When scheduling a post, associate media IDs with the scheduled post in the `PostMedia` table.

**Implementation Details:**

- Update `uploadMedia.ts` to save media records:

  ```typescript
  // After saving files to disk
  // Save media record to database
  const mediaRecord = {
    user_id: 1,
    file_path: savedFilePath,
    file_type: fileType,
    file_size: fileSize,
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Insert mediaRecord into Media table
  // ...
  ```

- Update `schedulePost.ts` to associate media:

  ```typescript
  // After inserting scheduled post
  const postId = insertedPostId;

  // For each mediaId, insert into PostMedia
  mediaIds.forEach(async (mediaId: number) => {
    // Insert into PostMedia
    // ...
  });
  ```

### **Step 5: Implement Azure Functions Timer Trigger**

**Objective:** Set up a scheduler that periodically checks for due posts and publishes them.

**Tasks:**

- Create an Azure Function with a Timer Trigger (e.g., every minute).
- In the function, connect to Azure SQL and query for posts where `scheduled_time_utc <= current UTC time` and `status = 'scheduled'`.
- Process each due post.

**Implementation Details:**

- **Timer Trigger Configuration:**

  ```json
  {
    "schedule": "0 * * * * *" // Runs every minute
  }
  ```

- **Function Logic:**

  ```javascript
  module.exports = async function (context, myTimer) {
    const currentTimeUTC = new Date();

    // Connect to Azure SQL
    // Query for due posts
    const query = `
      SELECT * FROM ScheduledPosts
      WHERE scheduled_time_utc <= @currentTimeUTC AND status = 'scheduled'
    `;

    // For each due post
    // - Fetch associated media
    // - Post to Twitter and Bluesky
    // - Update statuses in PostPlatformStatuses
    // - Update post status to 'posted' or 'failed'
  };
  ```

### **Step 6: Implement Posting Logic in Azure Function**

**Objective:** Post content to Twitter and Bluesky from the Azure Function.

**Tasks:**

- For each due post, retrieve content and media.
- Use existing posting logic (from API routes) to post to Twitter and Bluesky.
- Handle success and errors, updating the database accordingly.

**Implementation Details:**

- **Twitter Posting:**

  - Use the Twitter API to post content and media.
  - Use hardcoded credentials from `SocialMediaAccounts` table.

- **Bluesky Posting:**

  - Use the `@atproto/api` package to post content and media.
  - Use hardcoded credentials from `SocialMediaAccounts` table.

- **Update `PostPlatformStatuses`:**

  - Insert or update records with the status ('posted' or 'failed') and any error messages.

### **Step 7: Update Frontend to Display Scheduled Posts**

**Objective:** Show users their scheduled posts with local scheduled times.

**Tasks:**

- Create a new component (`ScheduledPosts.tsx`) to list scheduled posts.
- Fetch scheduled posts from the backend.
- Display scheduled time converted to user's local timezone.

**Implementation Details:**

- Create API route `/api/getScheduledPosts`:

  ```typescript
  // src/pages/api/getScheduledPosts.ts
  import { NextApiRequest, NextApiResponse } from 'next';
  import { DateTime } from 'luxon';

  export default async function getScheduledPosts(req: NextApiRequest, res: NextApiResponse) {
    // Fetch scheduled posts for user_id = 1
    // ...

    // Convert scheduled_time_utc to local time using user's timezone
    // ...

    res.status(200).json({ success: true, scheduledPosts });
  }
  ```

- Update `Editor.tsx` or create `ScheduledPosts.tsx`:

  ```tsx
  const ScheduledPosts = () => {
    const [posts, setPosts] = useState([]);

    useEffect(() => {
      fetch('/api/getScheduledPosts')
        .then((res) => res.json())
        .then((data) => {
          setPosts(data.scheduledPosts);
        });
    }, []);

    return (
      <div>
        <h2>Scheduled Posts</h2>
        {posts.map((post) => (
          <div key={post.id}>
            <p>{post.content}</p>
            <p>
              Scheduled for:{' '}
              {DateTime.fromISO(post.scheduled_time_utc)
                .setZone(post.user_timezone)
                .toLocaleString(DateTime.DATETIME_MED)}
            </p>
          </div>
        ))}
      </div>
    );
  };
  ```

### **Step 8: Handle Timezone Conversions**

**Objective:** Ensure accurate timezone conversions throughout the application.

**Tasks:**

- Use `luxon` for all datetime manipulations.
- When saving, convert local time to UTC.
- When displaying, convert UTC time back to user's timezone.

**Implementation Details:**

- **Saving Scheduled Time:**

  ```typescript
  const scheduledTimeUTC = scheduledTimeLocal.toUTC();
  const scheduledTimeUTCISO = scheduledTimeUTC.toISO();

  // Save scheduledTimeUTCISO to database
  ```

- **Fetching and Displaying Scheduled Time:**

  ```typescript
  const userTimezone = 'America/New_York'; // Retrieved from Users table

  const scheduledTimeLocal = DateTime.fromISO(post.scheduled_time_utc).setZone(userTimezone);
  ```

### **Step 9: Error Handling and Logging**

**Objective:** Ensure robust error handling in both the application and Azure Function.

**Tasks:**

- Implement try-catch blocks around API calls.
- Log errors for debugging purposes.
- Update statuses in the database appropriately.

**Implementation Details:**

- **In Azure Function:**

  ```javascript
  try {
    // Posting logic
  } catch (error) {
    // Update PostPlatformStatuses with 'failed' status and error message
  }
  ```

- **In API Routes:**

  ```typescript
  if (!content || !scheduledTimeLocalISO) {
    res.status(400).json({ success: false, error: 'Content and scheduled time are required.' });
    return;
  }
  ```

### **Step 10: Testing and Validation**

**Objective:** Ensure the scheduling feature works as expected.

**Tasks:**

- Test scheduling posts at different times and timezones.
- Verify that posts are published at the correct time.
- Check that media is correctly attached and posted.
- Confirm that statuses are updated in the database.

**Implementation Details:**

- Create test cases for various scenarios:

  - Scheduling a post in the future.
  - Scheduling a post in the past (should be handled appropriately).
  - Scheduling posts with media.
  - Handling failed postings.

- Manually verify posts appear on Twitter and Bluesky at the scheduled times.

---

## **7. Final File Structure**

```
/project-root
├── public
│   ├── Bluesky_Logo.svg
│   ├── twitter-x-logo-png-9.png
├── src
│   ├── app
│   │   ├── fonts
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components
│   │   ├── ui
│   │   │   ├── alert.tsx
│   │   │   ├── button.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── circle-progress.tsx
│   │   │   └── label.tsx
│   │   ├── Editor.tsx
│   │   ├── MediaUploader.tsx
│   │   └── ScheduledPosts.tsx   // New component
│   ├── lib
│   │   ├── api
│   │   │   ├── bluesky
│   │   │   ├── twitter
│   │   ├── media
│   │   │   └── mediaUtils.ts
│   │   └── utils.ts
│   ├── pages
│   │   └── api
│   │       ├── postToBluesky.ts
│   │       ├── postToTwitter.ts
│   │       ├── uploadMedia.ts
│   │       ├── schedulePost.ts      // New API route
│   │       └── getScheduledPosts.ts // New API route
│   └── styles
├── azure-functions
│   └── schedulePostsFunction
│       ├── function.json
│       └── index.js
├── .env.example
├── .env.local
├── .eslintrc.json
├── .gitignore
├── README.md
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── tsconfig.json
```

### **Timezone Handling with Luxon**

- **User's Timezone:**

  - Store the user's timezone in the `Users` table.
  - Retrieve and use this timezone for all datetime conversions.