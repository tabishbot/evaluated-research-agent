import { createServiceClient } from '@/lib/supabase/server';

interface CreateFeedbackParams {
  messageId: string;
  userId: string;
  rating: number; // 1 = thumbs down, 5 = thumbs up
  comment?: string;
}

export async function createFeedback({ messageId, userId, rating, comment }: CreateFeedbackParams) {
  const supabase = createServiceClient();

  // Upsert: one feedback per user per message
  const { data, error } = await supabase
    .from('feedback')
    .upsert(
      {
        message_id: messageId,
        user_id: userId,
        rating,
        comment: comment || null,
      },
      { onConflict: 'message_id,user_id' }
    )
    .select('id, rating')
    .single();

  if (error) {
    // If upsert fails due to no unique constraint, try insert/update manually
    if (error.code === '42P10' || error.message?.includes('unique')) {
      // Update existing feedback
      const { data: updated } = await supabase
        .from('feedback')
        .update({ rating, comment: comment || null })
        .eq('message_id', messageId)
        .eq('user_id', userId)
        .select('id, rating')
        .single();
      return updated;
    }
    console.error('Error creating feedback:', error);
    return null;
  }
  return data;
}

export async function getFeedback({ messageId, userId }: { messageId: string; userId: string }) {
  const supabase = createServiceClient();

  const { data } = await supabase
    .from('feedback')
    .select('id, rating, comment')
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .single();

  return data;
}
