import { NextApiRequest, NextApiResponse } from 'next';
import { DateTime } from 'luxon';
import sql from 'mssql';
import { getPool } from '@/lib/db';

export default async function schedulePost(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  /* // Temporarily disabled scheduling functionality
  try {
    const { content, scheduledTimeLocalISO, mediaIds, platforms } = req.body;
    console.log('Received request body:', req.body);

    // Validate required fields
    if (!content || !scheduledTimeLocalISO || !platforms || !Array.isArray(platforms)) {
      console.log('Validation failed:', { content, scheduledTimeLocalISO, platforms });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Convert scheduled time to UTC
    const scheduledTimeLocal = DateTime.fromISO(scheduledTimeLocalISO);
    if (!scheduledTimeLocal.isValid) {
      console.log('Invalid scheduled time:', scheduledTimeLocalISO);
      return res.status(400).json({ error: 'Invalid scheduled time' });
    }
    const scheduledTimeUTC = scheduledTimeLocal.toUTC().toJSDate();

    // Hardcoded user_id for prototype
    const userId = 1;

    // Get database pool
    const pool = await getPool();

    // Start a transaction
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      // Insert into ScheduledPosts table
      const result = await transaction.request()
        .input('userId', sql.Int, userId)
        .input('content', sql.NVarChar, content)
        .input('scheduledTimeUtc', sql.DateTime2, scheduledTimeUTC)
        .input('scheduledTimeLocal', sql.DateTime2, scheduledTimeLocal.toJSDate())
        .query(`
          INSERT INTO ScheduledPosts (user_id, content, scheduled_time_utc, scheduled_time_local, status, created_at, updated_at)
          OUTPUT INSERTED.id
          VALUES (@userId, @content, @scheduledTimeUtc, @scheduledTimeLocal, 'scheduled', GETDATE(), GETDATE());
        `);

      const postId = result.recordset[0].id;

      // Insert platform associations and their initial status
      for (const platformId of platforms) {
        await transaction.request()
          .input('postId', sql.Int, postId)
          .input('platformId', sql.Int, platformId)
          .query(`
            INSERT INTO PostPlatformStatuses (post_id, platform_id, status, error_message, created_at, updated_at)
            VALUES (@postId, @platformId, 'scheduled', NULL, GETDATE(), GETDATE());
          `);
      }

      // Insert media associations if any
      if (mediaIds && mediaIds.length > 0) {
        for (const mediaId of mediaIds) {
          await transaction.request()
            .input('postId', sql.Int, postId)
            .input('mediaId', sql.Int, mediaId)
            .query(`
              INSERT INTO PostMedia (post_id, media_id, created_at, updated_at)
              VALUES (@postId, @mediaId, GETDATE(), GETDATE());
            `);
        }
      }

      // Commit the transaction
      await transaction.commit();

      res.status(200).json({
        success: true,
        message: 'Post scheduled successfully',
        data: { postId }
      });
    } catch (error) {
      // Rollback the transaction on error
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Error scheduling post:', error);
    res.status(500).json({
      error: 'Failed to schedule post',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
  */
  // Return a placeholder success response
  res.status(200).json({
    success: true,
    message: 'Scheduling is temporarily disabled.',
    data: { postId: null }
  });
}
