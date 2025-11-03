export interface User {
  id: string;
  email: string;
}

export interface Chorespace {
  id: string;
  created_by: string;
  invite_code: string;
  max_recurring_chores_per_type?: number;
}

export interface Chore {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  assigned_to: string;
  chorespace_id: string;
  created_at: string;
  completed_at?: string;
  effort: number;
  category: string;
  due_date?: string;
  is_recurring?: boolean;
  recurrence_pattern?: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
}

export interface RecurringChore {
  id: string;
  title: string;
  description?: string;
  assigned_to: string;
  chorespace_id: string;
  created_at: string;
  effort: number;
  category: string;
  recurring_type: 'daily' | 'weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  time_of_day: string;
  last_created_at?: string;
  updated_at: string;
  completed?: boolean;
}

export interface AppContextType {
  session: any | null;
  userId: string | null;
  chorespaceId: string | null;
  chores: Chore[];
  userChores: Chore[];
  recurringChores: RecurringChore[];
  userProfiles: Record<string, { id: string; first_name: string; last_name?: string; avatar_icon?: string }>;
  loading: boolean;
  avatarIcon?: string;
  signUp: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  createChorespace: () => Promise<void>;
  joinChorespace: (inviteCode: string) => Promise<void>;
  addChore: (title: string, assignedTo: string, status?: string, effort?: number) => Promise<void>;
  updateChoreStatus: (choreId: string, status: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  fetchChores: (spaceId: string, filterUserId?: string) => Promise<void>;
  fetchAllChores: (spaceId: string) => Promise<void>;
  fetchUserChores: (spaceId: string, userId: string) => Promise<void>;
  fetchRecurringChores: (chorespaceId: string) => Promise<void>;
  toggleRecurringCompletion: (recurringChoreId: string, completed: boolean) => Promise<void>;
  updateProfileAvatar?: (icon: string) => Promise<void>;
  updateUserTimezone?: () => Promise<void>;
  fetchChorespaceDetails?: (chorespaceId: string) => Promise<void>;
  checkRecurringChoreLimit?: (chorespaceId: string, recurringType: 'daily' | 'weekly' | 'monthly') => Promise<boolean>;
  chorespaceDetails?: { max_recurring_chores_per_type: number } | null;
} 