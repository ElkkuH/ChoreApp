import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppContextType, Chore } from '../types/index';
import { supabase } from '../config/supabase';
import { Alert, Platform } from 'react-native';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [chorespaceId, setChorespaceId] = useState<string | null>(null);
  const [allChores, setAllChores] = useState<Chore[]>([]);
  const [userChores, setUserChores] = useState<Chore[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Helper to fetch and set session/profile/chorespace
    const handleSession = async (session: any) => {
      setSession(session);
      if (!session) {
        setUserId(null);
        setChorespaceId(null);
        setAllChores([]);
        setUserChores([]);
        setLoading(false);
        return;
      }
      if (session.user) {
        setUserId(session.user.id);
        setLoading(true);
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('chorespace_id')
          .eq('id', session.user.id)
          .maybeSingle();
        if (profileError) {
          setChorespaceId(null);
          setAllChores([]);
          setUserChores([]);
          setLoading(false);
          return;
        }
        if (profile?.chorespace_id) {
          setChorespaceId(profile.chorespace_id);
          // Fetch both all chores and user-specific chores
          await fetchAllChores(profile.chorespace_id);
          await fetchUserChores(profile.chorespace_id, session.user.id);
        } else {
          setChorespaceId(null);
          setAllChores([]);
          setUserChores([]);
        }
      }
      setLoading(false);
    };

    // Listen for auth state changes
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    // Initial session fetch
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  const fetchAllChores = async (spaceId: string) => {
    try {
      console.log('Fetching all chores for space:', spaceId);
      
      const { data, error } = await supabase
        .from('chores')
        .select('*')
        .eq('chorespace_id', spaceId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error in fetchAllChores:', error);
        throw error;
      }
      
      console.log('Fetched all chores:', data?.length || 0, 'items');
      setAllChores(data || []);
    } catch (error) {
      console.error('Error fetching all chores:', error);
      throw error;
    }
  };

  const fetchUserChores = async (spaceId: string, userId: string) => {
    try {
      console.log('Fetching chores for user:', userId);
      
      const { data, error } = await supabase
        .from('chores')
        .select('*')
        .eq('chorespace_id', spaceId)
        .eq('assigned_to', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error in fetchUserChores:', error);
        throw error;
      }
      
      console.log('Fetched user chores:', data?.length || 0, 'items');
      setUserChores(data || []);
    } catch (error) {
      console.error('Error fetching user chores:', error);
      throw error;
    }
  };

  const fetchChores = async (spaceId: string, filterUserId?: string) => {
    if (filterUserId) {
      await fetchUserChores(spaceId, filterUserId);
    } else {
      await fetchAllChores(spaceId);
    }
  };

  const signUp = async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            full_name: `${firstName} ${lastName}`,
          },
        },
      });
      
      if (error) throw error;
    } catch (error) {
      console.error('Error signing up:', error);
      throw error;
    }
  };

  const logIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.message === 'Email not confirmed') {
          if (Platform.OS === 'web') {
            window.alert('Email Not Verified\n\nPlease check your email and click the verification link to activate your account.');
          } else {
            Alert.alert(
              'Email Not Verified',
              'Please check your email and click the verification link to activate your account.',
              [{ text: 'OK' }]
            );
          }
        }
        throw error;
      }
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    }
  };

  const logOut = async () => {
    try {
      // Clear all session data
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Clear local state
      setSession(null);
      setUserId(null);
      setChorespaceId(null);
      setAllChores([]);
      setUserChores([]);
      
      // Clear any stored tokens
      await AsyncStorage.removeItem('supabase.auth.token');
      await AsyncStorage.removeItem('supabase.auth.refreshToken');
      
      // Force a session refresh
      await supabase.auth.getSession();
    } catch (error) {
      console.error('Error logging out:', error);
      throw error;
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
    } catch (error) {
      console.error('Error resetting password:', error);
      throw error;
    }
  };

  const createChorespace = async () => {
    try {
      const { data, error } = await supabase
        .rpc('create_chorespace');

      if (error) throw error;

      setChorespaceId(data);
      fetchChores(data);
    } catch (error) {
      console.error('Error creating chorespace:', error);
      throw error;
    }
  };

  const joinChorespace = async (inviteCode: string) => {
    try {
      console.log('Attempting to join with invite code:', inviteCode);
      
      const { data, error } = await supabase
        .rpc('join_chorespace', { input_invite_code: inviteCode });

      if (error) throw error;

      setChorespaceId(data);
      fetchChores(data);
    } catch (error) {
      console.error('Error joining chorespace:', error);
      throw error;
    }
  };

  const addChore = async (title: string, assignedTo: string, status: string = 'pending', effort: number = 1) => {
    try {
      console.log('Adding new chore:', { title, assignedTo, status, effort, chorespaceId });
      const choreData: any = {
        title,
        status,
        effort,
        assigned_to: assignedTo,
        chorespace_id: chorespaceId
      };
      if (status === 'completed') {
        choreData.completed_at = new Date().toISOString();
      }
      const { data, error } = await supabase
        .from('chores')
        .insert([choreData])
        .select();

      if (error) {
        console.error('Error adding chore:', error);
        throw error;
      }

      console.log('Chore added successfully:', data);
    } catch (error) {
      console.error('Error adding chore:', error);
      throw error;
    }
  };

  const updateChoreStatus = async (choreId: string, status: string) => {
    try {
      if (!chorespaceId) {
        throw new Error('No chorespaceId available');
      }

      if (!userId) {
        throw new Error('No userId available');
      }

      let updateObj: any = { status };
      if (status === 'completed') {
        updateObj.completed_at = new Date().toISOString();
      } else if (status === 'pending') {
        updateObj.completed_at = null;
      }

      const { error: updateError } = await supabase
        .from('chores')
        .update(updateObj)
        .eq('id', choreId);

      if (updateError) {
        console.error('Update error:', updateError);
        throw updateError;
      }
    } catch (error) {
      console.error('Error updating chore status:', error);
      throw error;
    }
  };

  const clearAllSessions = async () => {
    try {
      // Clear all session data
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Clear local state
      setSession(null);
      setUserId(null);
      setChorespaceId(null);
      setAllChores([]);
      setUserChores([]);
      
      // Clear any stored tokens
      await AsyncStorage.removeItem('supabase.auth.token');
      await AsyncStorage.removeItem('supabase.auth.refreshToken');
      
      // Force a session refresh
      await supabase.auth.getSession();
      
      console.log('All sessions cleared successfully');
    } catch (error) {
      console.error('Error clearing sessions:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider
      value={{
        session,
        userId,
        chorespaceId,
        chores: allChores,
        userChores,
        loading,
        signUp,
        logIn,
        logOut,
        forgotPassword,
        createChorespace,
        joinChorespace,
        addChore,
        updateChoreStatus,
        clearAllSessions,
        fetchChores,
        fetchAllChores,
        fetchUserChores,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}; 