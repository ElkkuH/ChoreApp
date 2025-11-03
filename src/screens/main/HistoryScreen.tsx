import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRelativeDateLabel } from '../../utils/dateLabel';
import { Calendar, DateData } from 'react-native-calendars';

interface UserProfile {
  id: string;
  first_name: string;
  avatar_icon?: string;
}

const HistoryScreen = () => {
  console.log('🚀 HistoryScreen render start');
  const startTime = performance.now();
  
  const { chores, chorespaceDetails, userProfiles } = useApp();
  console.log('📊 Context data loaded:', { 
    choresCount: chores.length, 
    userProfilesCount: Object.keys(userProfiles).length,
    time: performance.now() - startTime 
  });
  
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [chorespaceTimezone, setChorespaceTimezone] = useState<string>(deviceTimezone);

  // Fetch chorespace timezone (non-blocking with timeout)
  useEffect(() => {
    let isActive = true;
    const fetchChorespaceTimezone = async () => {
      try {
        const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('tz-timeout')), 2500));
        const request = supabase.from('chorespaces').select('timezone').single();
        const { data: chorespace }: any = await Promise.race([request, timeout]);
        if (!isActive) return;
        if (chorespace?.timezone) setChorespaceTimezone(chorespace.timezone);
      } catch (_err) {
        // Silently keep device timezone
      }
    };

    fetchChorespaceTimezone();
    return () => { isActive = false; };
  }, []);

  // Helper function to convert date to chorespace timezone
  const getDateInChorespaceTimezone = useCallback((dateString: string): string => {
    try {
      // Convert date to chorespace timezone
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (error) {
      // Fallback to string split if Date parsing fails
      return dateString.split('T')[0];
    }
  }, []);

  // Get completed chores (memoized)
  const completedChores = useMemo(() => {
    const start = performance.now();
    const result = chores.filter(chore => chore.status === 'completed');
    console.log('✅ Completed chores filtered:', { 
      count: result.length, 
      time: performance.now() - start 
    });
    return result;
  }, [chores]);

  // Group chores by date (YYYY-MM-DD) using chorespace timezone (memoized)
  const groupedChores = useMemo(() => {
    const start = performance.now();
    
    // Batch process all dates at once to minimize timezone conversion overhead
    const uniqueDates = new Set(completedChores.map(chore => chore.completed_at || chore.created_at));
    const dateKeyMap = new Map<string, string>();
    
    // Convert all unique dates once
    uniqueDates.forEach(dateString => {
      dateKeyMap.set(dateString, getDateInChorespaceTimezone(dateString));
    });
    
    const result = completedChores.reduce((acc, chore) => {
      const dateKey = dateKeyMap.get(chore.completed_at || chore.created_at)!;
      if (!acc[dateKey]) acc[dateKey] = [] as typeof completedChores;
      acc[dateKey].push(chore);
      return acc;
    }, {} as Record<string, typeof completedChores>);
    
    console.log('📅 Chores grouped by date:', { 
      dateCount: Object.keys(result).length, 
      uniqueDates: uniqueDates.size,
      time: performance.now() - start 
    });
    return result;
  }, [completedChores, getDateInChorespaceTimezone]);

  // State for selected date - initialize once using chorespace timezone
  const initialToday = useMemo(() => {
    try {
      return new Date().toLocaleDateString('en-CA', {
        timeZone: chorespaceTimezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  }, [chorespaceTimezone]);
  const [selectedDate, setSelectedDate] = useState<string>(initialToday);

  // Mark dates with completed chores and selected date (memoized)
  const markedDates = useMemo(() => {
    const start = performance.now();
    const result = Object.keys(groupedChores).reduce((acc, date) => {
      acc[date] = { 
        marked: true, 
        dotColor: colors.primary.main,
        // Add selected state if this is the selected date
        ...(date === selectedDate && { 
          selected: true, 
          selectedColor: colors.primary.main 
        })
      };
      return acc;
    }, {} as Record<string, any>);
    
    // Always ensure the selected date is marked, even if no chores
    if (selectedDate && !result[selectedDate]) {
      result[selectedDate] = { 
        selected: true, 
        selectedColor: colors.primary.main 
      };
    }
    
    console.log('📌 Marked dates created:', { 
      markedCount: Object.keys(result).length, 
      selectedDate,
      time: performance.now() - start 
    });
    return result;
  }, [groupedChores, selectedDate]);

  const getEffortLabel = (effort: number) => {
    switch (effort) {
      case 1:
        return 'Low';
      case 2:
        return 'Medium';
      case 3:
        return 'High';
      default:
        return 'Low';
    }
  };

  const getEffortColor = (effort: number) => {
    switch (effort) {
      case 1:
        return '#27ae60'; // Green
      case 2:
        return '#f1c40f'; // Yellow
      case 3:
        return '#e74c3c'; // Red
      default:
        return '#27ae60';
    }
  };

  // Memoized avatar component to prevent unnecessary re-renders
  const UserAvatar = React.memo(({ userId }: { userId: string }) => {
    const profile = userProfiles[userId];
    
    return (
      <View style={styles.avatarPlaceholder}>
        <Ionicons 
          name={profile?.avatar_icon as any || 'person-circle'} 
          size={24} 
          color={colors.primary.dark} 
        />
      </View>
    );
  });

  // Memoized chore item component
  const ChoreItem = React.memo(({ chore }: { chore: any }) => {
    const isRoutine = !!(
      (chore && (chore as any).recurring_chore_id) ||
      (chore && (chore as any).recurring_id) ||
      (chore && (chore as any).recurring_type) ||
      (chore && (chore as any).recurrence_pattern)
    );

    return (
      <View style={styles.choreItem}>
        <View style={styles.choreInfo}>
          <UserAvatar userId={chore.assigned_to} />
          <View style={styles.choreDetails}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.choreTitle}>{chore.title}</Text>
              {isRoutine && (
                <Ionicons
                  name="repeat"
                  size={14}
                  color={colors.text.secondary}
                  style={{ marginLeft: 6, opacity: 0.7 }}
                />
              )}
            </View>
            <View style={styles.effortContainer}>
              <Text style={styles.effortText}>{userProfiles[chore.assigned_to]?.first_name || 'Unknown'}</Text>
            </View>
          </View>
        </View>
        <View style={styles.pointsContainer}>
          <Ionicons 
            name={chore.effort === 1 ? 'leaf-outline' : chore.effort === 2 ? 'fitness-outline' : 'barbell-outline'} 
            size={16} 
            color={getEffortColor(chore.effort)} 
            style={{ marginRight: 4, opacity: 0.5 }}
          />
          <Text style={styles.pointsText}>{chore.effort}p</Text>
        </View>
      </View>
    );
  });

  console.log('🎨 HistoryScreen render complete:', { 
    totalTime: performance.now() - startTime 
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        
        <Calendar
          markedDates={markedDates}
          onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
          style={{ marginBottom: 20, borderRadius: 16, overflow: 'hidden' }}
          firstDay={1}
          theme={{
            backgroundColor: colors.background.default,
            selectedDayBackgroundColor: colors.primary.main,
            todayTextColor: colors.primary.main,
            dotColor: colors.primary.main,
            arrowColor: colors.primary.main,
            textDayFontFamily: 'Outfit-Regular',
            textMonthFontFamily: 'Outfit-Bold',
            textDayHeaderFontFamily: 'Outfit-Medium',
          }}
        />
        {groupedChores[selectedDate] && groupedChores[selectedDate].length > 0 ? (
          <View style={styles.dateGroup}>
            <Text style={styles.dateHeader}>{getRelativeDateLabel(selectedDate)}</Text>
            {groupedChores[selectedDate]
              .sort((a, b) => {
                const aTime = new Date(a.completed_at || a.created_at).getTime();
                const bTime = new Date(b.completed_at || b.created_at).getTime();
                return bTime - aTime; // Latest first
              })
              .map((chore) => (
                <ChoreItem key={chore.id} chore={chore} />
              ))}
          </View>
        ) : (
          <Text style={{ textAlign: 'center', color: '#aaa', marginTop: 40 }}>No chores for this day.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.paper,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 0,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 12,
  },
  choreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.default,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  choreInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  choreDetails: {
    flex: 1,
    marginLeft: 12,
  },
  choreTitle: {
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginBottom: 4,
  },
  effortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  effortIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  effortText: {
    fontSize: 12,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pointsText: {
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    opacity: 0.7,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
});

export default HistoryScreen; 
export default HistoryScreen; 