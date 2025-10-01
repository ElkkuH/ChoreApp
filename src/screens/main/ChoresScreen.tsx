import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput, StyleSheet, Text, ScrollView, TouchableOpacity, RefreshControl, SectionList, Animated, Easing, Alert, Modal } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Chore, RecurringChore } from '../../types/index';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getChoreIcon } from '../../components/getChoreIcon';
import { getRelativeDateLabel } from '../../utils/dateLabel';
import { supabase } from '../../config/supabase';
import { getNextDueDate } from '../../components/AddChoreModal';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chorespace: undefined;
  Chores: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Chores'>;

type Section = {
  title: string;
  data: RecurringChore[];
  icon?: keyof typeof Ionicons.glyphMap;
};

const ChoreItem: React.FC<{
  item: RecurringChore;
  onToggle: (recurringChoreId: string, completed: boolean) => void;
}> = ({ item, onToggle }) => {
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;
  const [isSlidingAway, setIsSlidingAway] = React.useState(false);
  const { colors } = require('../../theme');
  const { getChoreIcon } = require('../../components/getChoreIcon');

  const getEffortIcon = (value: number) => {
    switch (value) {
      case 1:
        return 'leaf-outline';
      case 2:
        return 'fitness-outline';
      case 3:
        return 'barbell-outline';
      default:
        return 'leaf-outline';
    }
  };

  const handleAnimatedToggle = async () => {
    // Disable undo: do nothing if already completed
    if (item.completed) return;
    await onToggle(item.id, !item.completed);
  };

  // Recurring templates may not have explicit due_date; omit label in template list

  return (
    <Animated.View
      style={[
        styles.choreItem,
        { transform: [{ translateX: slideAnim }], opacity: opacityAnim }
      ]}
    >
      {(item.completed || isSlidingAway) && (
        <View style={styles.completedOverlay} pointerEvents="none" />
      )}
      <View style={styles.choreContent}>
        <Ionicons
          name={getChoreIcon(item.category)}
          size={24}
          color={colors.primary.dark}
          style={styles.choreIcon}
        />
        <Text style={[
          styles.choreTitle,
          item.completed && styles.completedChoreTitle
        ]}>
          {item.title}
        </Text>
        {/* Templates view omits due date label */}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons
          name={getEffortIcon(item.effort)}
          size={22}
          color={colors.primary.dark}
          style={{ marginRight: 8, opacity: 0.5 }}
        />
        <TouchableOpacity
          style={[styles.checkButton, item.completed ? { opacity: 0.4 } : null]}
          onPress={handleAnimatedToggle}
          disabled={item.completed}
        >
          <Ionicons
            name={item.completed || isSlidingAway ? "checkmark-circle" : "ellipse-outline"}
            size={28}
            color={colors.primary.dark}
          />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const ChoresScreen: React.FC<Props> = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const { recurringChores, userId, chorespaceId, fetchRecurringChores, toggleRecurringCompletion } = useApp();
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [confirmUncompleteVisible, setConfirmUncompleteVisible] = useState(false);
  const [choreToUncomplete, setChoreToUncomplete] = useState<string | null>(null);

  // Unified recurrence filter for date ranges
  const recurrenceOptions = [
    { label: 'All', value: 'all' },
    { label: 'Daily', value: 'daily' },
    { label: 'Weekly', value: 'weekly' },
    { label: 'Monthly', value: 'monthly' },
  ] as const;
  type RecurrenceFilter = typeof recurrenceOptions[number]['value'];
  const [selectedRecurrence, setSelectedRecurrence] = useState<RecurrenceFilter>('all');

  // Set up real-time subscription
  useEffect(() => {
    if (!chorespaceId) return;

    // Subscribe to changes in the recurring_chores table
    const subscription = supabase
      .channel('recurring_chores_changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'recurring_chores',
          filter: `chorespace_id=eq.${chorespaceId}`
        },
        (payload) => {
          console.log('Real-time update received:', payload);
          // Refresh the recurring chores list when any change occurs
          if (chorespaceId && userId) {
            fetchRecurringChores(chorespaceId, userId);
          }
        }
      )
      .subscribe();

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [chorespaceId, userId]);

  // Initial fetch
  useEffect(() => {
    console.log('Current User ID:', userId);
    console.log('Current Chorespace ID:', chorespaceId);
    if (chorespaceId && userId) {
      fetchRecurringChores(chorespaceId, userId);
    }
  }, [chorespaceId, userId]);

  useEffect(() => {
    console.log('Recurring chores updated:', recurringChores);
  }, [recurringChores]);

  // Group completed chores by completed_at day
  const groupChoresByDay = (chores: Chore[]): { title: string; data: Chore[] }[] => {
    const groups: Record<string, Chore[]> = {};
    chores.forEach((chore: Chore) => {
      const dateObj = new Date(chore.completed_at ?? chore.created_at ?? 0);
      const dateKey = dateObj.toDateString();
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(chore);
    });
    return Object.keys(groups)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .map(dateKey => ({
        title: getRelativeDateLabel(dateKey),
        data: groups[dateKey].sort((a, b) => {
          const aTime = a.completed_at ? new Date(a.completed_at).getTime() : new Date(a.created_at ?? 0).getTime();
          const bTime = b.completed_at ? new Date(b.completed_at).getTime() : new Date(b.created_at ?? 0).getTime();
          return bTime - aTime;
        })
      }));
  };

  // Group chores by type
  const groupChoresByType = (chores: RecurringChore[]) => {
    const groups = {
      daily: [] as RecurringChore[],
      weekly: [] as RecurringChore[],
      monthly: [] as RecurringChore[],
      regular: [] as RecurringChore[]
    };

    // Single pass to preserve original ordering exactly
    chores.forEach(chore => {
      const pattern = (chore as any).recurrence_pattern ?? chore.recurring_type;
      if (pattern) {
        switch (pattern) {
          case 'daily':
            groups.daily.push(chore);
            return;
          case 'weekly':
            groups.weekly.push(chore);
            return;
          case 'monthly':
            groups.monthly.push(chore);
            return;
          default:
            groups.regular.push(chore);
            return;
        }
      }
      groups.regular.push(chore);
    });

    // Maintain original order; do not sort to avoid reordering on completion

    return groups;
  };

  // Maintain a stable, first-seen order for chores across re-fetches and status changes
  const orderMapRef = useRef<Record<string, number>>({});
  const nextIndexRef = useRef<number>(0);

  useEffect(() => {
    // Assign indexes to any new chores without changing existing ones
    recurringChores.forEach((chore) => {
      if (orderMapRef.current[chore.id] === undefined) {
        orderMapRef.current[chore.id] = nextIndexRef.current;
        nextIndexRef.current += 1;
      }
    });
  }, [recurringChores]);

  const filteredChores = recurringChores
    .filter(chore => chore.title.toLowerCase().includes(searchQuery.toLowerCase()));

  // Sort by stable first-seen index so completion does not move items
  const stablyOrderedChores = [...filteredChores].sort((a, b) => {
    const ia = orderMapRef.current[a.id] ?? Number.MAX_SAFE_INTEGER;
    const ib = orderMapRef.current[b.id] ?? Number.MAX_SAFE_INTEGER;
    return ia - ib;
  });

  const groupedChores = groupChoresByType(stablyOrderedChores as any);

  const handleAddChore = async () => {
    // For now, adding new ad-hoc chores is out of scope when listing recurring templates
    return;
  };

  const handleToggleChoreStatus = async (recurringChoreId: string, completed: boolean) => {
    try {
      await toggleRecurringCompletion(recurringChoreId, completed);
      if (chorespaceId && userId) {
        await fetchRecurringChores(chorespaceId, userId);
      }
    } catch (error) {
      console.error('Error toggling recurring template status:', error);
    }
  };

  const handleConfirmUncomplete = async () => {
    // Not used in templates view; keep for UI parity
    setConfirmUncompleteVisible(false);
    setChoreToUncomplete(null);
  };

  const handleCancelUncomplete = () => {
    setConfirmUncompleteVisible(false);
    setChoreToUncomplete(null);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (chorespaceId && userId) {
        await fetchRecurringChores(chorespaceId, userId);
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Custom Confirmation Modal */}
      <Modal
        visible={confirmUncompleteVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelUncomplete}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModal}>
            <Text style={styles.confirmTitle}>Mark as Incomplete?</Text>
            <Text style={styles.confirmMessage}>This will move the chore back to the "To Do" list.</Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity style={[styles.confirmButton, styles.cancelButton]} onPress={handleCancelUncomplete}>
                <Text style={[styles.confirmButtonText, styles.cancelButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmButton, styles.destructiveButton]} onPress={handleConfirmUncomplete}>
                <Text style={[styles.confirmButtonText, styles.destructiveButtonText]}>Yes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <View style={{ flex: 1 }}>
        <View>
          <View style={styles.header}>
            <Text style={styles.title}>My Chores</Text>
          </View>
          {/* Unified recurrence filter (All / Daily / Weekly / Monthly) */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20, marginTop: 20 }} contentContainerStyle={{ flexDirection: 'row', gap: 8 }}>
            {recurrenceOptions.map((opt) => {
              const isSelected = selectedRecurrence === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 0,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: isSelected ? colors.primary.dark : colors.background.default,
                    borderWidth: 1,
                    borderColor: colors.primary.main,
                    minWidth: 80,
                    marginRight: 6,
                    height: 40,
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.85}
                  onPress={() => setSelectedRecurrence(opt.value)}
                >
                  <Text style={{ color: isSelected ? colors.primary.contrast : colors.primary.dark, fontFamily: 'Outfit-Bold', fontSize: 12 }}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={24} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search chores..."
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  style={styles.clearButton}
                >
                  <Ionicons name="close-circle" size={20} color="#999" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
        <SectionList<RecurringChore, Section>
          sections={(() => {
            const sections: Section[] = [] as any;
            if (selectedRecurrence === 'all' || selectedRecurrence === 'daily') {
              sections.push({ title: 'Daily Chores', data: groupedChores.daily, icon: 'calendar-outline' });
            }
            if (selectedRecurrence === 'all' || selectedRecurrence === 'weekly') {
              sections.push({ title: 'Weekly Chores', data: groupedChores.weekly, icon: 'calendar-outline' });
            }
            if (selectedRecurrence === 'all' || selectedRecurrence === 'monthly') {
              sections.push({ title: 'Monthly Chores', data: groupedChores.monthly, icon: 'calendar-outline' });
            }
            // Intentionally omit Regular Chores section per request
            return sections;
          })()}
          renderItem={({ item }) => <ChoreItem key={item.id} item={item} onToggle={handleToggleChoreStatus} />}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={{ paddingBottom: 20 }}
          stickySectionHeadersEnabled
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderSectionHeader={({ section: { title, icon } }) => (
            <View style={styles.subHeaderContainer}>
              <Ionicons name={icon || 'list-outline'} size={20} color={colors.primary.dark} style={{ marginRight: 8 }} />
              <Text style={[styles.sectionHeader, { marginTop: 0, marginBottom: 0 }]}>{title}</Text>
            </View>
          )}
          ListEmptyComponent={
            filteredChores.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#aaa', marginTop: 40 }}>No chores found.</Text>
            ) : null
          }
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.paper,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 0,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.default,
    borderRadius: 12,
    paddingHorizontal: 12,
    // borderWidth: 1,
    // borderColor: '#ddd',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
  },
  clearButton: {
    padding: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  choreItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.background.default,
    borderRadius: 12,
    marginBottom: 10,
    // borderWidth: 1,
    // borderColor: '#ddd',
  },
  completedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background.paper,
    opacity: 0.5,
    borderRadius: 12,
    zIndex: 2,
  },
  choreContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  choreIcon: {
    marginRight: 12,
  },
  choreTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  completedChoreTitle: {
    textDecorationLine: 'line-through',
    color: colors.primary.dark,
  },
  checkButton: {
    padding: 4,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginTop: 10,
    marginBottom: 4,
  },
  subHeaderContainer: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 18,
    marginTop: 6,
    marginBottom: 6,
    marginLeft: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 2,
  },
  completedChoreItem: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.main,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmModal: {
    backgroundColor: colors.background.paper,
    borderRadius: 18,
    padding: 28,
    width: 320,
    maxWidth: '90%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
  confirmTitle: {
    fontSize: 20,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmMessage: {
    fontSize: 15,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    marginBottom: 24,
    textAlign: 'center',
    opacity: 0.85,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 16,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.background.default,
    borderWidth: 1,
    borderColor: colors.primary.main,
  },
  destructiveButton: {
    backgroundColor: colors.primary.main,
  },
  confirmButtonText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16,
  },
  cancelButtonText: {
    color: colors.primary.main,
  },
  destructiveButtonText: {
    color: '#fff',
  },
});

export default ChoresScreen; 