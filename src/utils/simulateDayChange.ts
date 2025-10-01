import { supabase } from '../config/supabase';

export const simulateDayChange = async (chorespaceId: string, newRecurringChoreId?: string) => {
  try {
    const { data, error } = await supabase.functions.invoke('simulate-day-change', {
      body: { chorespaceId, newRecurringChoreId }
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error in simulateDayChange:', error);
    return { success: false, error };
  }
}; 