import React, { useState, useEffect } from 'react';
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
}

const HistoryScreen = () => {
  const { chores } = useApp();
  const [userProfiles, setUserProfiles] = useState<Record<string, UserProfile>>({});

  // Fetch user profiles
  useEffect(() => {
    const fetchUserProfiles = async () => {
      try {
        // Get unique user IDs from chores
        const userIds = [...new Set(chores.map(chore => chore.assigned_to))];
        
        if (userIds.length === 0) return;

        console.log('Fetching profiles for user IDs:', userIds);

        // First get the chorespace members to get the correct user IDs
        const { data: membersData, error: membersError } = await supabase
          .from('chorespace_members')
          .select('user_id, first_name')
          .in('user_id', userIds);

        if (membersError) {
          console.error('Error fetching chorespace members:', membersError);
          throw membersError;
        }

        console.log('Fetched chorespace members:', membersData);

        // Create a map of user profiles
        const profilesMap = membersData.reduce((acc, member) => {
          acc[member.user_id] = {
            id: member.user_id,
            first_name: member.first_name
          };
          return acc;
        }, {} as Record<string, UserProfile>);

        console.log('Profiles map:', profilesMap);
        setUserProfiles(profilesMap);
      } catch (error) {
        console.error('Error fetching user profiles:', error);
      }
    };

    fetchUserProfiles();
  }, [chores]);

  // Get completed chores
  const completedChores = chores.filter(chore => chore.status === 'completed');

  // Group chores by date (YYYY-MM-DD)
  const groupedChores = completedChores.reduce((acc, chore) => {
    const dateObj = new Date(chore.completed_at || chore.created_at);
    const dateKey = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(chore);
    return acc;
  }, {} as Record<string, typeof completedChores>);

  // Mark dates with completed chores
  const markedDates = Object.keys(groupedChores).reduce((acc, date) => {
    acc[date] = { marked: true, dotColor: colors.primary.main };
    return acc;
  }, {} as Record<string, any>);

  // State for selected date
  const [selectedDate, setSelectedDate] = useState<string>(Object.keys(groupedChores)[0] || new Date().toISOString().split('T')[0]);
  if (selectedDate && !markedDates[selectedDate]) {
    markedDates[selectedDate] = { selected: true, selectedColor: colors.primary.main };
  } else if (selectedDate) {
    markedDates[selectedDate] = { ...markedDates[selectedDate], selected: true, selectedColor: colors.primary.main };
  }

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

  const renderUserAvatar = (userId: string) => {
    const profile = userProfiles[userId];
    console.log('Rendering avatar for user:', userId, 'Profile:', profile);
    
    return (
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>
          {profile?.first_name?.charAt(0).toUpperCase() || '?'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
      </View>

      <ScrollView style={styles.content}>
        <Calendar
          markedDates={markedDates}
          onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
          style={{ marginBottom: 20, borderRadius: 12, overflow: 'hidden' }}
          theme={{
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
            {groupedChores[selectedDate].map((chore) => (
              <View key={chore.id} style={styles.choreItem}>
                <View style={styles.choreInfo}>
                  {renderUserAvatar(chore.assigned_to)}
                  <View style={styles.choreDetails}>
                    <Text style={styles.choreTitle}>{chore.title}</Text>
                    <View style={styles.effortContainer}>
                      <View style={[
                        styles.effortIndicator,
                        { backgroundColor: getEffortColor(chore.effort) }
                      ]} />
                      <Text style={styles.effortText}>{getEffortLabel(chore.effort)} Effort</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="checkmark-circle" size={24} color={colors.primary.main} />
              </View>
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
    backgroundColor: 'white',
    padding: 20,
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
  content: {
    flex: 1,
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
    backgroundColor: '#f9f9f9',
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