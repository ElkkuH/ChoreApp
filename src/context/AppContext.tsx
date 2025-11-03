import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppContextType, Chore, RecurringChore } from '../types/index';
import { supabase } from '../config/supabase';
import { Alert, Platform } from 'react-native';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [chorespaceId, setChorespaceId] = useState<string | null>(null);
  const [chorespaceDetails, setChorespaceDetails] = useState<{ max_recurring_chores_per_type: number } | null>(null);
  const [allChores, setAllChores] = useState<Chore[]>([]);
  const [userChores, setUserChores] = useState<Chore[]>([]);
  const [recurringChores, setRecurringChores] = useState<RecurringChore[]>([]);
  const [userProfiles, setUserProfiles] = useState<Record<string, { id: string; first_name: string; last_name?: string; avatar_icon?: string }>>({});
  const [loading, setLoading] = useState(true);
  const [avatarIcon, setAvatarIcon] = useState<string>('person-circle');

  useEffect(() => {
    console.log('AppProvider mounted, initial loading state:', loading);
    
    // Helper to fetch and set session/profile/chorespace
    const handleSession = async (session: any) => {
      console.log('handleSession called with:', { 
        hasSession: !!session,
        userId: session?.user?.id,
        loading: loading 
      });
      
      setSession(session);
      if (!session) {
        console.log('No session, clearing state and setting loading to false');
        setUserId(null);
        setChorespaceId(null);
        setAllChores([]);
        setUserChores([]);
        setLoading(false);
        return;
      }
      
      if (session.user) {
        console.log('Session has user, setting userId:', session.user.id);
        setUserId(session.user.id);
        setLoading(true);
        
        try {
          console.log('Fetching profile for user:', session.user.id);
          
          // Add timeout to the profile fetch
          const profilePromise = supabase
          .from('profiles')
          .select('chorespace_id, avatar_icon')
          .eq('id', session.user.id)
          .maybeSingle();
            
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Profile fetch timeout')), 5000)
          );
          
          const { data: profile, error: profileError, status } = await Promise.race([
            profilePromise,
            timeoutPromise
          ]) as any;
          
          console.log('Profile fetch response:', { 
            status,
            hasData: !!profile,
            hasError: !!profileError,
            error: profileError ? JSON.stringify(profileError) : null
          });

        if (profileError) {
            console.error('Profile fetch error:', profileError);
            
            // Handle timeout error
            if (profileError.message === 'Profile fetch timeout') {
              console.error('Profile fetch timed out');
              Alert.alert(
                'Connection Error',
                'Unable to connect to the server. Please check your internet connection and try again.',
                [
                  {
                    text: 'OK',
                    onPress: async () => {
                      try {
                        await supabase.auth.signOut();
                        setSession(null);
                        setUserId(null);
                        setChorespaceId(null);
                        setAllChores([]);
                        setUserChores([]);
                      } catch (error) {
                        console.error('Error signing out:', error);
                      }
                    }
                  }
                ]
              );
              setLoading(false);
              return;
            }
            
            // Check if it's a missing profile error
            if (profileError.code === 'PGRST116') {
              console.log('Profile does not exist, creating new profile');
              try {
                // Create a new profile for the user
                const { data: newProfile, error: createError } = await supabase
                  .from('profiles')
                  .insert([
                    {
                      id: session.user.id,
                      email: session.user.email,
                      first_name: session.user.user_metadata?.first_name || '',
                      last_name: session.user.user_metadata?.last_name || '',
                      avatar_icon: 'person-circle'
                    }
                  ])
                  .select()
                  .single();

                if (createError) {
                  console.error('Error creating profile:', createError);
                  throw createError;
                }

                console.log('New profile created:', newProfile);
                setChorespaceId(null);
                setAllChores([]);
                setUserChores([]);
                setAvatarIcon('person-circle');
              } catch (createError) {
                console.error('Error in profile creation:', createError);
                Alert.alert(
                  'Error',
                  'Failed to create profile. Please try again.',
                  [
                    {
                      text: 'OK',
                      onPress: async () => {
                        try {
                          await supabase.auth.signOut();
                          setSession(null);
                          setUserId(null);
                          setChorespaceId(null);
                          setAllChores([]);
                          setUserChores([]);
                        } catch (error) {
                          console.error('Error signing out:', error);
                        }
                      }
                    }
                  ]
                );
                setLoading(false);
                return;
              }
            } else {
              Alert.alert(
                'Error',
                'Failed to load profile. Please try again.',
                [
                  {
                    text: 'OK',
                    onPress: async () => {
                      try {
                        await supabase.auth.signOut();
                        setSession(null);
                        setUserId(null);
                        setChorespaceId(null);
                        setAllChores([]);
                        setUserChores([]);
                      } catch (error) {
                        console.error('Error signing out:', error);
                      }
                    }
                  }
                ]
              );
          setLoading(false);
          return;
        }
          }
          
        if (profile) {
            if (profile.avatar_icon) {
              setAvatarIcon(profile.avatar_icon);
            }
        }
        
        if (profile?.chorespace_id) {
            console.log('Setting chorespaceId:', profile.chorespace_id);
          setChorespaceId(profile.chorespace_id);
            try {
          // Fetch chorespace details and chores
              await Promise.all([
                fetchChorespaceDetails(profile.chorespace_id),
                fetchAllChores(profile.chorespace_id),
                fetchUserChores(profile.chorespace_id, session.user.id),
                fetchRecurringChores(profile.chorespace_id, session.user.id)
              ]);
            } catch (error) {
              console.error('Error fetching chorespace data:', error);
            }
        } else {
            console.log('No chorespace_id in profile, clearing state');
          setChorespaceId(null);
          setAllChores([]);
          setUserChores([]);
          setRecurringChores([]);
        }
        } catch (error) {
          console.error('Error in handleSession:', error);
          Alert.alert(
            'Error',
            'An unexpected error occurred. Please try again.',
            [
              {
                text: 'OK',
                onPress: async () => {
                  try {
                    await supabase.auth.signOut();
                    setSession(null);
                    setUserId(null);
                    setChorespaceId(null);
                    setAllChores([]);
                    setUserChores([]);
                  } catch (error) {
                    console.error('Error signing out:', error);
                  }
                }
              }
            ]
          );
        } finally {
          console.log('Setting loading to false after session handling');
          setLoading(false);
        }
      }
    };

    // Listen for auth state changes
    console.log('Setting up auth state change listener');
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event);
      handleSession(session);
    });

    return () => {
      console.log('Cleaning up auth state change listener');
      listener?.subscription.unsubscribe();
    };
  }, []);

  // Update timezone when app opens and periodically
  useEffect(() => {
    if (userId) {
      // Update timezone immediately when user is available
      updateUserTimezone();
      
      // Update timezone every 30 minutes to handle travel/timezone changes
      const interval = setInterval(() => {
        updateUserTimezone();
      }, 30 * 60 * 1000); // 30 minutes
      
      return () => clearInterval(interval);
    }
  }, [userId]);

  const fetchAllChores = async (chorespaceId: string) => {
    console.log('fetchAllChores started for chorespace:', chorespaceId);
    try {
      const { data, error } = await supabase
        .from('chores')
        .select('*')
        .eq('chorespace_id', chorespaceId);

      if (error) {
        console.error('Error in fetchAllChores:', error);
        throw error;
      }
      console.log('fetchAllChores completed successfully, items:', data?.length || 0);
      setAllChores(data || []);
    } catch (error) {
      console.error('Error fetching all chores:', error);
      setAllChores([]);
    }
  };

  const fetchUserChores = async (chorespaceId: string, userId: string) => {
    console.log('fetchUserChores started for user:', userId);
    try {
      const { data, error } = await supabase
        .from('chores')
        .select('*')
        .eq('chorespace_id', chorespaceId)
        .eq('assigned_to', userId);

      if (error) {
        console.error('Error in fetchUserChores:', error);
        throw error;
      }
      console.log('fetchUserChores completed successfully, items:', data?.length || 0);
      setUserChores(data || []);
    } catch (error) {
      console.error('Error fetching user chores:', error);
      setUserChores([]);
    }
  };

  const fetchRecurringChores = async (chorespaceId: string) => {
    console.log('fetchRecurringChores started for chorespace:', chorespaceId);
    try {
      const { data, error } = await supabase
        .from('recurring_chores')
        .select('*')
        .eq('chorespace_id', chorespaceId);

      console.log('fetchRecurringChores query result:', { data, error });

      if (error) {
        console.error('Error in fetchRecurringChores:', error);
        throw error;
      }
      console.log('fetchRecurringChores completed successfully, items:', data?.length || 0);
      if (data && data.length > 0) {
        console.log('fetchRecurringChores first item:', data[0]);
      }
      setRecurringChores(data || []);
      
      // Fetch user profiles asynchronously without blocking
      fetchUserProfiles(chorespaceId).catch(error => {
        console.error('Error fetching user profiles (non-blocking):', error);
      });
    } catch (error) {
      console.error('Error fetching recurring chores:', error);
      setRecurringChores([]);
    }
  };

  const fetchUserProfiles = async (chorespaceId: string) => {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('User profiles fetch timeout')), 5000)
      );
      
      const fetchPromise = supabase
        .from('chorespace_members')
        .select('user_id, first_name, last_name, avatar_icon')
        .eq('chorespace_id', chorespaceId);

      const { data, error } = await Promise.race([fetchPromise, timeoutPromise]) as any;

      if (error) {
        console.error('Error fetching user profiles:', error);
        return;
      }

      const profilesMap = data.reduce((acc, member) => {
        acc[member.user_id] = {
          id: member.user_id,
          first_name: member.first_name,
          last_name: member.last_name,
          avatar_icon: member.avatar_icon
        };
        return acc;
      }, {} as Record<string, { id: string; first_name: string; last_name?: string; avatar_icon?: string }>);

      setUserProfiles(profilesMap);
    } catch (error) {
      console.error('Error fetching user profiles:', error);
    }
  };

  const toggleRecurringCompletion = async (recurringChoreId: string, completed: boolean) => {
    try {
      if (!chorespaceId) throw new Error('No chorespaceId available');
      if (!userId) throw new Error('No userId available');

      // Fetch the recurring chore to copy metadata
      const { data: rc, error: rcError } = await supabase
        .from('recurring_chores')
        .select('*')
        .eq('id', recurringChoreId)
        .maybeSingle();

      if (rcError) throw rcError;
      if (!rc) throw new Error('Recurring chore not found');

      // Update completed flag
      const { error: updError } = await supabase
        .from('recurring_chores')
        .update({ completed })
        .eq('id', recurringChoreId);

      if (updError) throw updError;

      // If marking completed, insert a copy into chores for history
      if (completed) {
        const insertObj: any = {
          title: rc.title,
          description: rc.description ?? null,
          status: 'completed',
          assigned_to: rc.assigned_to,
          chorespace_id: rc.chorespace_id,
          effort: rc.effort,
          category: rc.category,
          completed_at: new Date().toISOString(),
          is_recurring: true,
          recurring_chore_id: rc.id,
          recurrence_pattern: rc.recurrence_pattern ?? rc.recurring_type ?? null,
          day_of_week: rc.day_of_week ?? null,
          day_of_month: rc.day_of_month ?? null,
        };

        const { error: insError } = await supabase
          .from('chores')
          .insert(insertObj);

        if (insError) throw insError;
      }

      // Refresh local cache
      await fetchRecurringChores(chorespaceId, userId);
    } catch (error) {
      console.error('Error toggling recurring completion:', error);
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

      // Optionally log completion for recurring chores before status update
      if (status === 'completed') {
        // Fetch chore to get metadata
        const { data: chore, error: fetchError } = await supabase
          .from('chores')
          .select('*')
          .eq('id', choreId)
          .maybeSingle();

        if (fetchError) {
          console.error('Error fetching chore before completion log:', fetchError);
        }

        if (chore && chore.is_recurring) {
          const { error: completionError } = await supabase
            .from('chore_completions')
            .insert({
              chore_id: chore.id,
              recurring_chore_id: chore.recurring_chore_id,
              chorespace_id: chore.chorespace_id,
              completed_by: userId,
              title: chore.title,
              description: chore.description,
              category: chore.category,
              effort: chore.effort,
              completed_at: new Date().toISOString(),
            });

          if (completionError) {
            console.error('Error logging chore completion:', completionError);
          }
        }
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
      setRecurringChores([]);
      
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

  const updateProfileAvatar = async (icon: string) => {
    try {
      if (!userId) throw new Error('No userId');
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_icon: icon })
        .eq('id', userId);
      if (error) throw error;
      setAvatarIcon(icon);
    } catch (error) {
      console.error('Error updating avatar:', error);
      throw error;
    }
  };

  const updateUserTimezone = async () => {
    try {
      if (!userId) return;
      
      // Get device timezone
      const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      
      // Update user's timezone in database
      const { error } = await supabase
        .from('profiles')
        .update({ timezone: deviceTimezone })
        .eq('id', userId);
        
      if (error) {
        console.error('Error updating timezone:', error);
      } else {
        console.log('Updated user timezone to:', deviceTimezone);
      }
    } catch (error) {
      console.error('Error detecting/updating timezone:', error);
    }
  };

  const fetchChorespaceDetails = async (chorespaceId: string) => {
    try {
      const { data, error } = await supabase
        .from('chorespaces')
        .select('max_recurring_chores_per_type')
        .eq('id', chorespaceId)
        .single();

      if (error) throw error;
      
      setChorespaceDetails({
        max_recurring_chores_per_type: data.max_recurring_chores_per_type || 3
      });
    } catch (error) {
      console.error('Error fetching chorespace details:', error);
      // Set default if fetch fails
      setChorespaceDetails({ max_recurring_chores_per_type: 3 });
    }
  };

  const checkRecurringChoreLimit = async (chorespaceId: string, recurringType: 'daily' | 'weekly' | 'monthly'): Promise<boolean> => {
    try {
      // Get current count of recurring chores for this type
      const { data: existingChores, error: countError } = await supabase
        .from('recurring_chores')
        .select('id')
        .eq('chorespace_id', chorespaceId)
        .eq('recurrence_pattern', recurringType);

      if (countError) throw countError;

      // Get the limit from chorespace details
      const limit = chorespaceDetails?.max_recurring_chores_per_type || 3;
      
      return (existingChores?.length || 0) < limit;
    } catch (error) {
      console.error('Error checking recurring chore limit:', error);
      return false;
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
        recurringChores,
        userProfiles,
        loading,
        avatarIcon,
        signUp,
        logIn,
        logOut,
        forgotPassword,
        createChorespace,
        joinChorespace,
        addChore,
        updateChoreStatus,
        toggleRecurringCompletion,
        clearAllSessions,
        fetchChores,
        fetchAllChores,
        fetchUserChores,
        fetchRecurringChores,
        updateProfileAvatar,
        updateUserTimezone,
        fetchChorespaceDetails,
        checkRecurringChoreLimit,
        chorespaceDetails,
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