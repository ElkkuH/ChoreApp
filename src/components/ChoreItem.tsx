import React from 'react';
import { supabase } from '../config/supabase';
import { getNextDueDate } from './AddChoreModal';

interface ChoreItemProps {
  chore: any;
  onComplete?: (id: string) => void;
}

const ChoreItem: React.FC<ChoreItemProps> = ({ chore, onComplete }) => {
  const handleComplete = async () => {
    console.log('handleComplete called for chore:', chore);
    try {
      // If it's a recurring chore, create the next instance before marking as complete
      if (chore.is_recurring) {
        console.log('Creating next instance for recurring chore');
        let nextDueDate: Date;
        if (chore.recurrence_pattern === 'monthly' && chore.day_of_month === 31) {
          // For monthly chores with day_of_month=31, set the due date to the last day of the next month
          const now = new Date();
          const nextMonth = new Date(now);
          nextMonth.setMonth(nextMonth.getMonth() + 1, 0); // 0th day of next month is the last day of the current month
          nextDueDate = nextMonth;
        } else {
          nextDueDate = getNextDueDate(
            chore.recurrence_pattern,
            chore.day_of_week,
            chore.day_of_month
          );
        }
        console.log('Next due date calculated:', nextDueDate);

        // Create the next instance
        const { data: newChore, error: createError } = await supabase
          .from('chores')
          .insert({
            title: chore.title,
            chorespace_id: chore.chorespace_id,
            status: 'pending',
            assigned_to: chore.assigned_to,
            effort: chore.effort,
            category: chore.category,
            due_date: nextDueDate.toISOString(),
            is_recurring: true,
            recurrence_pattern: chore.recurrence_pattern,
            day_of_week: chore.day_of_week,
            day_of_month: chore.day_of_month,
          })
          .select()
          .single();

        if (createError) {
          console.error('Error creating next instance:', createError);
          throw createError;
        }
        console.log('Next instance created:', newChore);
      }

      // Mark the current chore as complete
      const { error: completeError } = await supabase
        .from('chores')
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', chore.id);

      if (completeError) {
        console.error('Error completing chore:', completeError);
        throw completeError;
      }
      console.log('Chore marked as complete');
      onComplete?.(chore.id);
    } catch (error) {
      console.error('Error in handleComplete:', error);
    }
  };

  // ...render logic for the chore item...
  return null;
};

export default ChoreItem; 