import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Image, TouchableOpacity, ImageBackground, Dimensions, Modal, TextInput, TouchableWithoutFeedback, RefreshControl, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../config/supabase';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme';
import { FAB } from 'react-native-paper';
import AddChoreModal from '../../components/AddChoreModal';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getChoreIcon } from '../../components/getChoreIcon';
import { getRelativeDateLabel } from '../../utils/dateLabel';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true
  }),
});

async function registerForPushNotificationsAsync(userId: string) {
  let token;
  
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Constants.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return;
    }
    token = (await Notifications.getExpoPushTokenAsync()).data;
    
    // Store the token in Supabase
    const { error } = await supabase
      .from('user_push_tokens')
      .upsert({
        user_id: userId,
        push_token: token,
        device_type: Platform.OS,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,push_token'
      });

    if (error) {
      console.error('Error storing push token:', error);
    }
  } else {
    console.log('Must use physical device for Push Notifications');
  }

  return token;
}

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chorespace: undefined;
  Chores: undefined;
  History: undefined;
  Profile: undefined;
  Notifications: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ChorespaceUser {
  id: string;
  email: string;
  user_id: string;
  first_name: string;
  last_name: string;
  chores_done?: number;
  avatar_icon?: string;
}

const HomeScreen = () => {
  console.log('🚀 HomeScreen render start');
  const startTime = performance.now();
  
  const { chorespaceId, chores: allChores, fetchAllChores, userId, avatarIcon } = useApp();
  console.log('📊 Context data loaded:', { 
    choresCount: allChores.length, 
    chorespaceId,
    userId,
    time: performance.now() - startTime 
  });
  
  const [users, setUsers] = useState<ChorespaceUser[]>([]);
  const [userProfiles, setUserProfiles] = useState<Record<string, ChorespaceUser>>({});
  const theme = useTheme();
  const ghostAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuAnimation = useRef(new Animated.Value(0)).current;
  const messyAnimation = useRef(new Animated.Value(0)).current;
  const [expoPushToken, setExpoPushToken] = useState<string>('');

  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const TOP_HEIGHT = screenHeight * 0.4;
  const BOTTOM_HEIGHT = screenHeight - TOP_HEIGHT;

  const navigation = useNavigation<NavigationProp>();

  const [refreshing, setRefreshing] = useState(false);

  const dateRanges = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 days', value: 'week' },
    { label: 'Last 30 days', value: 'month' },
  ];

  const [selectedRange, setSelectedRange] = useState<'today' | 'week' | 'month'>('week');

  // Dropdown state for date filter
  const [showDateDropdown, setShowDateDropdown] = useState(false);

  const getDateRange = (range: 'today' | 'yesterday' | 'week' | 'month') => {
    const now = new Date();
    let start: Date, end: Date;
    switch (range) {
      case 'today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        break;
      case 'week':
        start = new Date(now);
        start.setDate(now.getDate() - 6); // last 7 days includes today
        start.setHours(0, 0, 0, 0);
        end = new Date(now);
        end.setHours(23, 59, 59, 999);
        break;
      case 'month':
        start = new Date(now);
        start.setDate(now.getDate() - 29); // last 30 days includes today
        start.setHours(0, 0, 0, 0);
        end = new Date(now);
        end.setHours(23, 59, 59, 999);
        break;
      default:
        start = now;
        end = now;
    }
    return { start, end };
  };

  const { start: filterStart, end: filterEnd } = useMemo(() => getDateRange(selectedRange), [selectedRange]);

  // Calculate cleanliness based on completed chores in the last week
  const calculateCleanliness = () => {
    const start = performance.now();
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // Get completed chores from the last week
    const recentCompletedChores = allChores.filter(chore => 
      chore.status === 'completed' && 
      new Date(chore.created_at) >= oneWeekAgo
    );

    // Calculate total effort points
    const totalEffort = recentCompletedChores.reduce(
      (sum, chore) => sum + (chore.effort || 1),
      0
    );

    // Calculate cleanliness based on effort points
    // Assuming 100 effort points per week is "clean" (100%)
    const maxEffortPerWeek = 100;
    const cleanliness = Math.min(Math.round((totalEffort / maxEffortPerWeek) * 100), 100);

    console.log('🧹 Cleanliness calculation:', {
      recentCompletedChores: recentCompletedChores.length,
      totalEffort,
      cleanliness,
      time: performance.now() - start
    });

    return cleanliness;
  };

  // Memoized cleanliness calculation to prevent unnecessary recalculations
  const cleanliness = useMemo(() => {
    return calculateCleanliness();
  }, [allChores]);

  // Popup state
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const popupOpacity = useRef(new Animated.Value(0)).current;

  const [barWidth, setBarWidth] = useState(0);
  const circleSize = 30;

  const [isAddChoreModalVisible, setIsAddChoreModalVisible] = useState(false);
  const [newChoreTitle, setNewChoreTitle] = useState('');
  const [newChoreDescription, setNewChoreDescription] = useState('');

  // Popup for user effort
  const [userPopup, setUserPopup] = useState<{ userId: string; visible: boolean; x: number; y: number } | null>(null);
  const popupTimer = useRef<NodeJS.Timeout | null>(null);

  // Memoized helper to get completed chores and effort for a user in the current filter
  const getUserEffortStats = useCallback((userId: string) => {
    const userCompletedChores = allChores.filter(
      chore =>
        chore.assigned_to === userId &&
        chore.status === 'completed' &&
        chore.completed_at &&
        new Date(chore.completed_at) >= filterStart &&
        new Date(chore.completed_at) < filterEnd
    );
    const totalEffort = userCompletedChores.reduce((sum, chore) => sum + (chore.effort || 1), 0);
    return { count: userCompletedChores.length, totalEffort };
  }, [allChores, filterStart, filterEnd]);

  // Memoized handler for avatar press
  const handleAvatarPress = useCallback((userId: string, event: any) => {
    // Get touch position for popup placement
    const { pageX, pageY } = event.nativeEvent;
    setUserPopup({ userId, visible: true, x: pageX, y: pageY });
    // Remove auto-close timer - menu stays open until clicked elsewhere
  }, []);

  useEffect(() => {
    if (chorespaceId) {
      // Fetch all chores for the chorespace to ensure correct level calculations
      fetchAllChores(chorespaceId);

      // Subscribe to chore changes
      const channel = supabase.channel('chores-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'chores',
            filter: `chorespace_id=eq.${chorespaceId}`
          },
          (payload) => {
            console.log('Chore change received:', payload);
            // Refresh chores when any change occurs
            fetchAllChores(chorespaceId);
          }
        )
        .subscribe((status) => {
          console.log('Chores subscription status:', status);
        });

      // Cleanup subscription
      return () => {
        channel.unsubscribe();
      };
    }
  }, [chorespaceId]);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!chorespaceId) return;

      try {
        const { data: members, error } = await supabase
          .from('chorespace_members')
          .select('*')
          .eq('chorespace_id', chorespaceId);

        if (error) throw error;

        const formattedUsers: ChorespaceUser[] = members.map(member => ({
          id: member.user_id,
          email: member.email,
          user_id: member.user_id,
          first_name: member.first_name,
          last_name: member.last_name || '',
          chores_done: 20, // Placeholder
          avatar_icon: member.avatar_icon || 'person-circle'
        }));

        // Create a map for quick user lookup
        const profilesMap = formattedUsers.reduce((acc, user) => {
          acc[user.id] = user;
          return acc;
        }, {} as Record<string, ChorespaceUser>);

        setUsers(formattedUsers);
        setUserProfiles(profilesMap);
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };

    fetchUsers();
  }, [chorespaceId]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(messyAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(messyAnimation, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    return () => {
      messyAnimation.stopAnimation();
    };
  }, []);

  useEffect(() => {
    // Determine message based on cleanliness
    let message = '';
    if (cleanliness < 25) message = 'What a mess! ';
    else if (cleanliness < 50) message = 'Could use a clean up...';
    else if (cleanliness < 75) message = 'Getting there!';
    else message = 'Looking tidy!';
    setPopupMessage(message);
    setShowPopup(true);
    popupOpacity.setValue(0);
    Animated.timing(popupOpacity, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(popupOpacity, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => setShowPopup(false));
    }, 5000);
    return () => clearTimeout(timer);
  }, []); // Only on mount

  const getInitials = (firstName: string) => {
    return firstName.charAt(0).toUpperCase();
  };

  const getFullName = (firstName: string) => {
    return firstName;
  };

  const onPressIn = () => {
    Animated.spring(scaleAnimation, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnimation, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handleAddPress = useCallback(() => {
    setIsMenuOpen(!isMenuOpen);
    Animated.spring(menuAnimation, {
      toValue: isMenuOpen ? 0 : 1,
      useNativeDriver: true,
    }).start();
  }, [isMenuOpen, menuAnimation]);

  const handleAICamera = useCallback(() => {
    // TODO: Implement AI camera functionality
    setIsMenuOpen(false);
  }, []);

  const handleAddTask = useCallback(() => {
    setIsMenuOpen(false);
    setIsAddChoreModalVisible(true);
  }, []);

  const handleChoreAdded = useCallback(() => {
    // Refresh chores when a new chore is added
    if (chorespaceId) {
      fetchAllChores(chorespaceId);
    }
  }, [chorespaceId, fetchAllChores]);

  const calculateUserLevel = useCallback((userId: string) => {
    const start = performance.now();
    // Get all completed chores for this specific user in the selected date range
    const userCompletedChores = allChores.filter(
      chore =>
        chore.assigned_to === userId &&
        chore.status === 'completed' &&
        chore.completed_at &&
        new Date(chore.completed_at) >= filterStart &&
        new Date(chore.completed_at) < filterEnd
    );

    // Calculate total effort points for this user only
    const totalEffort = userCompletedChores.reduce(
      (sum, chore) => sum + (chore.effort || 1), 
      0
    );

    // Level calculation:
    // Level 1: 0-10 points
    // Level 2: 11-30 points
    // Level 3: 31-60 points
    // Level 4: 61-100 points
    // Level 5: 101+ points
    let level, progress;
    if (totalEffort <= 10) {
      level = 1;
      progress = (totalEffort / 10) * 100;
    } else if (totalEffort <= 30) {
      level = 2;
      progress = ((totalEffort - 10) / 20) * 100;
    } else if (totalEffort <= 60) {
      level = 3;
      progress = ((totalEffort - 30) / 30) * 100;
    } else if (totalEffort <= 100) {
      level = 4;
      progress = ((totalEffort - 60) / 40) * 100;
    } else {
      level = 5;
      progress = 100;
    }

    console.log(`👤 User ${userId} level calculation:`, { 
      level, 
      progress, 
      totalEffort,
      userCompletedChores: userCompletedChores.length,
      time: performance.now() - start
    });
    return { level, progress };
  }, [allChores, filterStart, filterEnd]);

  const getLevelColor = useCallback((level: number) => {
    switch (level) {
      case 1:
        return '#3498db'; // Blue
      case 2:
        return '#9b59b6'; // Purple
      case 3:
        return '#f1c40f'; // Yellow
      case 4:
        return '#e67e22'; // Orange
      case 5:
        return '#e74c3c'; // Red
      default:
        return '#3498db';
    }
  }, []);

  // Suppress TS error for custom navigation event
  // @ts-expect-error: 'addTask' is a custom event
  const unsubscribe = navigation.addListener('addTask', () => {
    setIsAddChoreModalVisible(true);
  });

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (chorespaceId) {
        await fetchAllChores(chorespaceId);
      }
    } finally {
      setRefreshing(false);
    }
  };

  // Memoized user level data for rendering
  const userLevelData = useMemo(() => {
    const start = performance.now();
    const result = users.map(user => {
      const { level, progress } = calculateUserLevel(user.id);
      return { ...user, level, progress };
    });
    console.log('👥 User level data calculated:', { 
      userCount: result.length, 
      time: performance.now() - start 
    });
    return result;
  }, [users, allChores, selectedRange]);

  // Memoized recent completed chores to prevent recalculation on every render
  const recentCompletedChores = useMemo(() => {
    const start = performance.now();
    const result = allChores
      .filter(chore => 
        chore.status === 'completed' && 
        chore.completed_at && 
        new Date(chore.completed_at) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      )
      .sort((a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime())
      .slice(0, 5);
    
    console.log('📋 Recent completed chores calculated:', { 
      count: result.length, 
      time: performance.now() - start 
    });
    return result;
  }, [allChores]);

  const handleHaunt = async (targetUserId: string) => {
    try {
      const { data: targetUser } = await supabase
        .from('chorespace_members')
        .select('first_name')
        .eq('user_id', targetUserId)
        .single();

      const { data: currentUser } = await supabase
        .from('chorespace_members')
        .select('first_name')
        .eq('user_id', userId)
        .single();

      if (!currentUser) {
        throw new Error('Current user not found');
      }

      // Get the target user's push token
      const { data: pushTokenData } = await supabase
        .from('user_push_tokens')
        .select('push_token')
        .eq('user_id', targetUserId)
        .single();

      // Create a notification for the target user
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: targetUserId,
          type: 'haunt',
          message: `${currentUser.first_name} is haunting you! Are you slacking off or working hard on your chores? 👻`,
          created_at: new Date().toISOString(),
          read: false
        });

      if (error) throw error;

      // Send push notification if we have the token
      if (pushTokenData?.push_token) {
        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: pushTokenData.push_token,
            title: '👻 You\'ve been haunted!',
            body: `${currentUser.first_name} is haunting you! Are you slacking off or working hard on your chores?`,
            data: { type: 'haunt' },
            sound: 'default',
            priority: 'high',
          }),
        });
      }

      // Show success message
      setPopupMessage('👻 Haunt sent!');
      setShowPopup(true);
      popupOpacity.setValue(0);
      Animated.timing(popupOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
      const timer = setTimeout(() => {
        Animated.timing(popupOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start(() => setShowPopup(false));
      }, 2000);

      // Close the user popup
      setUserPopup(null);
    } catch (error) {
      console.error('Error sending haunt:', error);
      // Show error message
      setPopupMessage('Failed to send haunt 😢');
      setShowPopup(true);
    }
  };

  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // Add this function to check for unread notifications
  const checkUnreadNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', userId)
        .eq('read', false);

      if (error) throw error;
      setUnreadNotifications(data.length);
    } catch (error) {
      console.error('Error checking unread notifications:', error);
    }
  };

  // Add this useEffect to check for unread notifications
  useEffect(() => {
    checkUnreadNotifications();

    // Subscribe to notification changes
    const channel = supabase.channel('notifications-count')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Notification change received:', payload);
          // Immediately check for unread count
          checkUnreadNotifications();
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    // Cleanup subscription
    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  // Add this useEffect to check count when returning to the screen
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      checkUnreadNotifications();
    });

    return unsubscribe;
  }, [navigation]);

  // Request notification permissions and get push token
  useEffect(() => {
    if (userId) {
      registerForPushNotificationsAsync(userId).then(token => {
        if (token) {
          setExpoPushToken(token);
        }
      });
    }

    // Set up notification response handler
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
      // Navigate to notifications screen when notification is tapped
      navigation.navigate('Notifications');
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }, [userId]);

  console.log('🎨 HomeScreen render complete:', { 
    totalTime: performance.now() - startTime 
  });

  return (
    <View style={{ flex: 1 }}>
      {/* Background layers */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 250, backgroundColor: colors.background.paper, zIndex: 0 }} />
      <View style={{ position: 'absolute', top: 250, left: 0, right: 0, bottom: 0, backgroundColor: colors.primary.main, zIndex: 0 }} />
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        {/* Invisible touch handler for closing popup */}
        {userPopup && (
          <TouchableWithoutFeedback onPress={() => setUserPopup(null)}>
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 998 }} />
          </TouchableWithoutFeedback>
        )}
        {/* Popup message */}
        {showPopup && (
          <Animated.View style={{
            position: 'absolute',
            top: 30,
            left: 0,
            right: 0,
            alignItems: 'center',
            zIndex: 100,
            opacity: popupOpacity,
          }}>
            <Text style={{
              fontFamily: 'Outfit-Bold',
              fontSize: 18,
              paddingHorizontal: 24,
              paddingVertical: 10,
              borderRadius: 18,
              borderWidth: 2,
              borderColor: '#fff',
              backgroundColor: 'rgba(255,255,255,0.95)',
              color: '#ba5a31',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.12,
              shadowRadius: 4,
              elevation: 6,
              textAlign: 'center',
              overflow: 'hidden',
            }}>
              {cleanliness < 25 ? 'What a mess! ' :
               cleanliness < 50 ? 'Could use a clean up...' :
               cleanliness < 75 ? 'Getting there!' :
               'Looking tidy!'}
            </Text>
          </Animated.View>
        )}

        <ScrollView
          contentContainerStyle={{ paddingTop: 0, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onScrollBeginDrag={() => setUserPopup(null)}
        >
          {/* Top section: background, ghost, kitchen sink */}
          {true && (
          <View style={{ width: '100%', height: 250, backgroundColor: colors.background.paper, position: 'relative', zIndex: 1 }}>
            {/* Notification Button */}
            <TouchableOpacity 
              style={{
                position: 'absolute',
                top: 20,
                left: 20,
                zIndex: 100,
                padding: 8,
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderRadius: 20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
              onPress={() => navigation.navigate('Notifications')}
            >
              <View>
                <Ionicons name="notifications-outline" size={32} color={colors.primary.main} />
                {unreadNotifications > 0 && (
                  <View style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    backgroundColor: '#ff3b30',
                    borderRadius: 10,
                    minWidth: 20,
                    height: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: '#fff',
                  }}>
                    <Text style={{
                      color: '#fff',
                      fontSize: 12,
                      fontFamily: 'Outfit-Bold',
                      paddingHorizontal: 4,
                    }}>
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            {/* Profile Button */}
            <TouchableOpacity 
              style={{
                position: 'absolute',
                top: 20,
                right: 20,
                zIndex: 100,
                padding: 8,
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderRadius: 20,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
              onPress={() => navigation.navigate('Profile')}
            >
              <Ionicons name={avatarIcon as any || 'person-circle-outline'} size={32} color={colors.primary.main} />
            </TouchableOpacity>

            <Animated.Image 
              source={require('../../assets/pngs/messy.png')} 
              style={{ 
                position: 'absolute', 
                top: 60, 
                right: 30, 
                width: 90,
                height: 90,
                transform: [{
                  translateY: messyAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -8]
                  })
                }]
              }} 
              resizeMode="contain" 
            />
            <Image source={require('../../assets/pngs/kitchen_sink.png')} style={{ position: 'absolute', bottom: -40, left: 40, width: 150, height: 150 }} resizeMode="contain" />
          </View>
          )}
          {/* Bottom section: progress bar and user cards */}
          <View style={{ width: '100%', backgroundColor: colors.primary.main, alignItems: 'center', flex: 1, paddingTop: 20, position: 'relative' }}>
            {/* Progress bar section with label tab above */}
            {false && (
              <>
                <View style={{
                  marginBottom: 0,
                  backgroundColor: 'hsla(15, 58%, 46%, 0.3)',
                  borderTopLeftRadius: 16,
                  borderTopRightRadius: 16,
                  borderBottomLeftRadius: 0,
                  borderBottomRightRadius: 0,
                  paddingHorizontal: 22,
                  paddingVertical: 7,
                  alignItems: 'center',
                  zIndex: 10,
                }}>
                  <Text style={{
                    fontFamily: 'Outfit-Bold',
                    fontSize: 10,
                    color: 'rgb(145 79 50)',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}>House Condition</Text>
                </View>
                {/* Progress bar container */}
                <View style={{
                  marginHorizontal: 18,
                  marginTop: 0,
                  marginBottom: 36,
                  borderRadius: 22,
                  backgroundColor: 'hsla(15, 58%, 46%, 0.3)',
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  width: '95%',
                  alignSelf: 'center',
                  position: 'relative',
                }}>
                  <Text style={{ fontFamily: 'Outfit-Bold', fontSize: 14, color: '#fff', marginRight: 12 }}>Dirty</Text>
                  <View style={{ flex: 1, alignItems: 'center', position: 'relative', height: 28, alignSelf: 'stretch' }}>
                    <LinearGradient
                      colors={['#e74c3c', '#f1c40f', '#27ae60']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        width: '100%',
                        height: 28,
                        borderRadius: 14,
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: '#333',
                      }}
                      onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
                    />
                    {/* Cover overlay to hide the unfilled part */}
                    <View
                      style={{
                        position: 'absolute',
                        top: 2,
                        bottom: 2,
                        right: 2,
                        width: `${100 - cleanliness}%`,
                        backgroundColor: '#fff',
                        borderTopRightRadius: 14,
                        borderBottomRightRadius: 14,
                      }}
                    />
                  </View>
                  <Text style={{ fontFamily: 'Outfit-Bold', fontSize: 14, color: '#fff', marginLeft: 12 }}>Clean</Text>
                </View>
              </>
            )}
            {/* Household Contributions Container */}
            <View
              style={{
                width: '94%',
                alignSelf: 'center',
                backgroundColor: '#fff',
                borderRadius: 20,
                paddingVertical: 24,
                paddingHorizontal: 10,
                marginTop: 8,
                marginBottom: 24,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.10,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginLeft: 8, marginRight: 8 }}>
                <Text
                  style={{
                    fontFamily: 'Outfit-Bold',
                    fontSize: 16,
                    color: colors.primary.dark,
                    textAlign: 'left',
                    letterSpacing: 0.2,
                  }}
                >
                  Household Effort
                </Text>
                <View style={{ marginLeft: 12 }}>
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 6,
                      paddingHorizontal: 14,
                      borderRadius: 14,
                      backgroundColor: colors.background.paper,
                      minWidth: 110,
                    }}
                    onPress={() => setShowDateDropdown((v) => !v)}
                    activeOpacity={0.85}
                  >
                    <Text style={{ color: colors.text.primary, fontFamily: 'Outfit-Medium', fontSize: 14 }}>
                      {dateRanges.find(r => r.value === selectedRange)?.label}
                    </Text>
                    <Ionicons name={showDateDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text.primary} style={{ marginLeft: 6 }} />
                  </TouchableOpacity>
                  {showDateDropdown && (
                    <View style={{
                      position: 'absolute',
                      top: 38,
                      right: 0,
                      backgroundColor: '#fff',
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.primary.main,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.12,
                      shadowRadius: 6,
                      elevation: 8,
                      minWidth: 110,
                      zIndex: 100,
                    }}>
                      {dateRanges.map((range) => (
                        <TouchableOpacity
                          key={range.value}
                          style={{
                            paddingVertical: 8,
                            paddingHorizontal: 14,
                            backgroundColor: selectedRange === range.value ? colors.primary.light : '#fff',
                            borderTopLeftRadius: range.value === dateRanges[0].value ? 12 : 0,
                            borderTopRightRadius: range.value === dateRanges[0].value ? 12 : 0,
                            borderBottomLeftRadius: range.value === dateRanges[dateRanges.length - 1].value ? 12 : 0,
                            borderBottomRightRadius: range.value === dateRanges[dateRanges.length - 1].value ? 12 : 0,
                          }}
                          onPress={() => {
                            setSelectedRange(range.value as typeof selectedRange);
                            setShowDateDropdown(false);
                          }}
                        >
                          <Text style={{ color: colors.text.primary, fontFamily: 'Outfit-Medium', fontSize: 14 }}>{range.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', gap: 12, paddingHorizontal: 4, marginTop: 0, marginBottom: 0, alignItems: 'flex-end' }}>
                {userLevelData.map((user, idx) => {
                  // Find the user with the highest effort points
                  const maxEffort = Math.max(...userLevelData.map(u => getUserEffortStats(u.id).totalEffort));
                  const isLeading = getUserEffortStats(user.id).totalEffort === maxEffort && maxEffort > 0;
                  
                  // Scale the size based on whether they're leading
                  const size = isLeading ? 95 : 90;
                  const strokeWidth = 8;
                  const radius = (size - strokeWidth) / 2;
                  const circumference = 2 * Math.PI * radius;
                  const progressValue = user.progress / 100;
                  
                  return (
                    <View key={user.id} style={{ alignItems: 'center', justifyContent: 'flex-start', width: size + 24, height: size + 40 }}>
                      <Text style={{
                        fontSize: 13,
                        fontFamily: 'Outfit-Medium',
                        color: colors.primary.dark,
                        marginBottom: 4,
                        textAlign: 'center',
                        opacity: 0.5,
                        zIndex: 2,
                      }}>{user.first_name}</Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={(e) => handleAvatarPress(user.id, e)}
                        style={{ alignItems: 'center', justifyContent: 'center', width: size + 24, height: size + 24, right: -14 }}
                      >
                        <Svg width={size} height={size} style={{ position: 'absolute', top: 0, left: 0 }}>
                          <Circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            stroke="#eee"
                            strokeWidth={strokeWidth}
                            fill="none"
                          />
                          <Circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            stroke={getLevelColor(user.level)}
                            strokeWidth={strokeWidth}
                            fill="none"
                            strokeDasharray={`${circumference * (5/6)},${circumference}`}
                            strokeDashoffset={circumference * (5/6) * (1 - progressValue)}
                            strokeLinecap="round"
                            transform={`rotate(120 ${size / 2} ${size / 2})`}
                          />
                        </Svg>
                        <View style={{
                          width: size - strokeWidth * 2,
                          height: size - strokeWidth * 2,
                          borderRadius: (size - strokeWidth * 2) / 2,
                          backgroundColor: colors.primary.light,
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'absolute',
                          top: strokeWidth,
                          left: strokeWidth,
                        }}>
                          <Ionicons 
                            name={user.avatar_icon as any || 'person-circle'} 
                            size={isLeading ? 33 : 32} 
                            color={colors.primary.dark} 
                          />
                        </View>
                        <View style={{
                          position: 'absolute',
                          bottom: 20,
                          left: '50%',
                          transform: [{ translateX: -32 }],
                          backgroundColor: getLevelColor(user.level),
                          borderRadius: 10,
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          minWidth: 40,
                          alignItems: 'center',
                          justifyContent: 'center',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.12,
                          shadowRadius: 2,
                          elevation: 2,
                        }}>
                          <Text style={{ fontSize: 12, fontFamily: 'Outfit-Bold', color: '#fff' }}>
                            {getUserEffortStats(user.id).totalEffort} pts
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* Recent Completed Chores Container */}
            <View
              style={{
                width: '94%',
                alignSelf: 'center',
                backgroundColor: '#fff',
                borderRadius: 20,
                paddingVertical: 24,
                paddingHorizontal: 20,
                marginTop: 0,
                marginBottom: 24,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.10,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <Text
                  style={{
                    fontFamily: 'Outfit-Bold',
                    fontSize: 16,
                    color: colors.primary.dark,
                    textAlign: 'left',
                    letterSpacing: 0.2,
                  }}
                >
                  Recent Completed Chores
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('History')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    borderRadius: 14,
                    backgroundColor: colors.background.paper,
                  }}
                >
                  <Text style={{ color: colors.primary.main, fontFamily: 'Outfit-Medium', fontSize: 14, marginRight: 4 }}>
                    View All
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.primary.main} />
                </TouchableOpacity>
              </View>

              {recentCompletedChores.map((chore, index) => {
                // Check if this chore is from the same user as the previous one
                const isSameUserAsPrevious = index > 0 && 
                  recentCompletedChores[index - 1].assigned_to === chore.assigned_to;
                
                return (
                  <View
                    key={chore.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: isSameUserAsPrevious ? 6 : 12,
                      paddingTop: isSameUserAsPrevious ? 6 : 12,
                      paddingBottom: isSameUserAsPrevious ? 6 : 12,
                      borderBottomWidth: index < 4 ? 1 : 0,
                      borderBottomColor: colors.background.default,
                    }}
                  >
                    {/* Only show avatar if it's a different user from the previous chore */}
                    {!isSameUserAsPrevious && (
                      <View style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.primary.light,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        <Ionicons
                          name={userProfiles[chore.assigned_to]?.avatar_icon as any || 'person-circle'}
                          size={18}
                          color={colors.primary.dark}
                        />
                      </View>
                    )}
                    
                    {/* Add left margin when no avatar is shown to align with text above */}
                    <View style={{ 
                      flex: 1,
                      marginLeft: isSameUserAsPrevious ? 44 : 0, // 32px avatar width + 12px margin
                    }}>
                      <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 14, color: colors.primary.dark }}>
                        {chore.title}
                      </Text>
                      <Text style={{ fontFamily: 'Outfit-Regular', fontSize: 12, color: colors.primary.main, marginTop: 2 }}>
                        {`${userProfiles[chore.assigned_to]?.first_name || 'Unknown'} • ${getRelativeDateLabel(chore.completed_at!)}`}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons
                        name={chore.effort === 1 ? 'leaf-outline' : chore.effort === 2 ? 'fitness-outline' : 'barbell-outline'}
                        size={16}
                        color={chore.effort === 1 ? '#27ae60' : chore.effort === 2 ? '#f1c40f' : '#e74c3c'}
                        style={{ marginRight: 4, opacity: 0.5 }}
                      />
                      <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 12, color: colors.primary.dark, opacity: 0.7 }}>
                        {chore.effort}p
                      </Text>
                    </View>
                  </View>
                );
              })}

              {recentCompletedChores.length === 0 && (
                <Text style={{ 
                  textAlign: 'center', 
                  color: colors.primary.main, 
                  fontFamily: 'Outfit-Medium', 
                  fontSize: 14,
                  marginTop: 8,
                  opacity: 0.7
                }}>
                  No chores completed in the last 7 days
                </Text>
              )}
            </View>
          </View>
        </ScrollView>

        <AddChoreModal
          isVisible={isAddChoreModalVisible}
          onClose={() => setIsAddChoreModalVisible(false)}
          chorespaceId={chorespaceId || ''}
          createdBy={userId || ''}
          onChoreAdded={handleChoreAdded}
        />

        {userPopup && userPopup.visible && (
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={{
                position: 'absolute',
                left: userPopup.x - 60,
                top: userPopup.y - 120,
                backgroundColor: '#fff',
                borderRadius: 12,
                padding: 14,
                minWidth: 120,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 6,
                elevation: 8,
                zIndex: 999,
              }}
            >
            <Text style={{ fontFamily: 'Outfit-Bold', fontSize: 16, color: colors.primary.dark, marginBottom: 4 }}>
              {users.find(u => u.id === userPopup.userId)?.first_name}
            </Text>
            <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 14, color: colors.primary.main }}>
              {getUserEffortStats(userPopup.userId).count} completed chores
            </Text>
            <Text style={{ fontFamily: 'Outfit-Regular', fontSize: 13, color: colors.primary.dark, marginBottom: 12 }}>
              {getUserEffortStats(userPopup.userId).totalEffort} effort points
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: colors.primary.light,
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 20,
                flexDirection: 'row',
                alignItems: 'center',
              }}
              onPress={() => handleHaunt(userPopup.userId)}
            >
              <Ionicons name="alert-circle-outline" size={16} color={colors.primary.dark} style={{ marginRight: 6 }} />
              <Text style={{ fontFamily: 'Outfit-SemiBold', fontSize: 14, color: colors.primary.dark }}>
                Haunt
              </Text>
            </TouchableOpacity>
          </View>
          </TouchableWithoutFeedback>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontFamily: 'Outfit-SemiBold',
    marginBottom: 30,
    color: '#efbcd5ff', // fairy-tale color
  },
  houseContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  houseImage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ghostInHouse: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  membersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 20,
  },
  memberCard: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 25,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  initialsCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  initials: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    fontWeight: 'bold',
  },
  memberName: {
    fontSize: 20,
    fontFamily: 'Outfit-Medium',
    marginBottom: 10,
    textTransform: 'capitalize',
  },
  choreCount: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    fontWeight: 'bold',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    zIndex: 10,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barMeterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    marginTop: -10,
    gap: 10,
    padding: 18,
    borderRadius: 12,
  },
  barMeter: {
    flex: 1,
    height: 22,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  barFill: {
    display: 'none', // No longer used
  },
  barCover: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  barLabel: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16,
    letterSpacing: 1,
    color: colors.primary.contrast,
  },
  popupContainer: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  popupText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 6,
    textAlign: 'center',
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
  },
  fabMenuContainer: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    zIndex: 2,
  },
  fabMenuItem: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  fabMenuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    width: 140,
  },
  fabMenuText: {
    marginLeft: 8,
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    flexShrink: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  closeButton: {
    padding: 5,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  submitButton: {
    backgroundColor: colors.primary.main,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  profileButton: {
    padding: 4,
  },
  notificationButton: {
    padding: 4,
  },
  backButton: {
    padding: 4,
  },
});

export default HomeScreen; 