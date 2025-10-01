export type Chore = {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'completed';
  assigned_to: string;
  chorespace_id: string;
  created_at?: string;
  completed_at?: string;
  last_completed_at?: string;
  due_date?: string;
  next_occurrence_date?: string;
  effort: number;
  category: string;
  is_recurring: boolean;
  recurrence_pattern?: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
}; 