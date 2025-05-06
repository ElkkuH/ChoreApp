export interface User {
  id: string;
  email: string;
}

export interface Chorespace {
  id: string;
  created_by: string;
  invite_code: string;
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
}

export interface AppContextType {
  session: any | null;
  userId: string | null;
  chorespaceId: string | null;
  chores: Chore[];
  userChores: Chore[];
  loading: boolean;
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
} 