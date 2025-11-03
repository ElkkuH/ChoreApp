import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, TextInput, StyleSheet, Text, ScrollView, TouchableOpacity, RefreshControl, SectionList, Animated, Easing, Alert, Modal, Platform } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Chore, RecurringChore } from '../../types/index';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Svg, Circle } from 'react-native-svg';
import { getChoreIcon } from '../../components/getChoreIcon';
import { getRelativeDateLabel } from '../../utils/dateLabel';
import { supabase } from '../../config/supabase';
import { getNextDueDate } from '../../components/AddChoreModal';
import ReusableChoreItem from '../../components/ReusableChoreItem';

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
}> = React.memo(({ item, onToggle }) => {
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const checkScaleAnim = React.useRef(new Animated.Value(0)).current;
  const sparkleAnim = React.useRef(new Animated.Value(0)).current;
  const [isSlidingAway, setIsSlidingAway] = React.useState(false);
  const [isCompleting, setIsCompleting] = React.useState(false);
  const [showFill, setShowFill] = React.useState(false);
  const fillOpacityAnim = React.useRef(new Animated.Value(0)).current;

  // Reset fill state when chore completion changes (but not during completion or when null)
  React.useEffect(() => {
    if (!isCompleting && item.completed !== null) {
      if (item.completed) {
        setShowFill(true);
        fillOpacityAnim.setValue(1);
      } else {
        setShowFill(false);
        fillOpacityAnim.setValue(0);
      }
    }
  }, [item.completed, isCompleting, fillOpacityAnim]);

  // Cleanup animations on unmount
  React.useEffect(() => {
    return () => {
      fillOpacityAnim.stopAnimation();
      scaleAnim.stopAnimation();
      sparkleAnim.stopAnimation();
    };
  }, [fillOpacityAnim, scaleAnim, sparkleAnim]);
  const { colors } = require('../../theme');
  const { getChoreIcon } = require('../../components/getChoreIcon');

  // Recurrence label and color-coding
  const recurrence: string = (item as any).recurrence_pattern || (item as any).recurring_type || 'regular';
  const recurrenceInfo = (() => {
    switch (recurrence) {
      case 'daily':
        return { label: 'Daily', bg: '#FFF3C4' };
      case 'weekly':
        return { label: 'Weekly', bg: '#D7E8F7' };
      case 'monthly':
        return { label: 'Monthly', bg: '#E9D9FF' };
      default:
        return { label: 'Chores', bg: colors.background.default };
    }
  })();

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

  const handleDonePress = async () => {
    // Disable undo: do nothing if already completed
    if (item.completed) return;
    
    setIsCompleting(true);
    
    // Simple opacity animation for mobile compatibility
    setShowFill(true);
    fillOpacityAnim.setValue(0);
    
    // Use React Native's Animated.timing with native driver for mobile performance
    Animated.timing(fillOpacityAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true, // Opacity can use native driver
    }).start((finished) => {
      if (finished) {
        // Only update the chore status after the animation is completely done
        onToggle(item.id, !item.completed).then(() => {
          setTimeout(() => {
            setIsCompleting(false);
          }, 100);
        });
      }
    });
  };

  return (
    <Animated.View
      style={[
        styles.choreItem,
        { transform: [{ translateX: slideAnim }], opacity: opacityAnim, backgroundColor: recurrenceInfo.bg }
      ]}
    >
      {(item.completed || isSlidingAway) && (
        <View style={styles.completedOverlay} pointerEvents="none" />
      )}
      <View style={styles.choreContent}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Ionicons name="calendar-outline" size={16} color={colors.primary.dark} style={{ marginRight: 8 }} />
          <Text style={styles.recurrenceLabel}>{recurrenceInfo.label}</Text>
        </View>
        <View style={styles.titleRow}>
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
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons
          name={getEffortIcon(item.effort)}
          size={18}
          color={item.effort === 1 ? '#27ae60' : item.effort === 2 ? '#f1c40f' : '#e74c3c'}
          style={{ marginRight: 6, opacity: 0.7 }}
        />
        <TouchableOpacity
          style={[
            styles.doneButtonContainer,
            {
              backgroundColor: item.completed ? '#4CAF50' : 'white',
              borderColor: item.completed ? '#4CAF50' : '#CCCCCC',
            },
          ]}
          onPress={handleDonePress}
          disabled={item.completed}
          activeOpacity={0.7}
        >
          {/* Opacity animation overlay */}
          {showFill && (
            <Animated.View
              style={[
                styles.fillOverlay,
                {
                  opacity: fillOpacityAnim,
                },
              ]}
            />
          )}
          <Ionicons 
            name="checkmark-sharp" 
            size={24} 
            color={item.completed || isCompleting ? 'white' : '#CCCCCC'}
            style={{ zIndex: 1 }}
          />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
});

const ChoresScreen: React.FC<Props> = () => {
  console.log('🚀 ChoresScreen render start');
  const startTime = performance.now();
  
  const [searchQuery, setSearchQuery] = useState('');
  const { recurringChores, userId, chorespaceId, fetchRecurringChores, toggleRecurringCompletion } = useApp();
  console.log('📊 Context data loaded:', { 
    recurringChoresCount: recurringChores.length,
    userId,
    chorespaceId,
    time: performance.now() - startTime 
  });
  
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [confirmUncompleteVisible, setConfirmUncompleteVisible] = useState(false);
  const [choreToUncomplete, setChoreToUncomplete] = useState<string | null>(null);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [popupData, setPopupData] = useState<{ points: number; weeklyTotal: number } | null>(null);
  const popupScaleAnim = useRef(new Animated.Value(0)).current;
  const popupOpacityAnim = useRef(new Animated.Value(0)).current;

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
          if (chorespaceId) {
            fetchRecurringChores(chorespaceId);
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
    if (chorespaceId) {
      fetchRecurringChores(chorespaceId);
    }
  }, [chorespaceId]);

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
    .filter(chore => chore.assigned_to === userId) // Only show chores assigned to current user
    .filter(chore => chore.title.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter(chore => {
      if (selectedRecurrence === 'all') return true;
      const rec = (chore as any).recurrence_pattern ?? (chore as any).recurring_type ?? 'regular';
      return rec === selectedRecurrence;
    });

  // Sort by stable first-seen index so completion does not move items
  const getRecurrence = (chore: any) => (chore as any).recurrence_pattern ?? (chore as any).recurring_type ?? 'regular';
  const recurrenceRank = (recurrence: string) => {
    switch (recurrence) {
      case 'daily':
        return 0;
      case 'weekly':
        return 1;
      case 'monthly':
        return 2;
      default:
        return 3;
    }
  };

  const recurrenceSortedChores = [...filteredChores].sort((a, b) => {
    const ra = recurrenceRank(getRecurrence(a));
    const rb = recurrenceRank(getRecurrence(b));
    if (ra !== rb) return ra - rb; // daily -> weekly -> monthly -> others
    const ia = orderMapRef.current[a.id] ?? Number.MAX_SAFE_INTEGER;
    const ib = orderMapRef.current[b.id] ?? Number.MAX_SAFE_INTEGER;
    return ia - ib; // stable within group
  });

  const groupedChores = groupChoresByType(recurrenceSortedChores as any);

  // Progress counter for current user's recurring chores
  const { completedCount, totalCount, progress } = useMemo(() => {
    const userChores = recurringChores.filter(c => c.assigned_to === userId);
    const total = userChores.length;
    const completed = userChores.filter(c => !!c.completed).length;
    const pct = total > 0 ? completed / total : 0;
    return { completedCount: completed, totalCount: total, progress: pct };
  }, [recurringChores, userId]);

  const handleAddChore = async () => {
    // For now, adding new ad-hoc chores is out of scope when listing recurring templates
    return;
  };

  const calculateWeeklyEffortPoints = async () => {
    if (!chorespaceId || !userId) return 0;
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    try {
      // Get completed chores from the last week from the chores table
      const { data: completedChores, error } = await supabase
        .from('chores')
        .select('effort, completed_at')
        .eq('chorespace_id', chorespaceId)
        .eq('assigned_to', userId)
        .eq('status', 'completed')
        .gte('completed_at', oneWeekAgo.toISOString());
      
      if (error) {
        console.error('Error fetching weekly effort points:', error);
        return 0;
      }
      
      return completedChores?.reduce((sum, chore) => sum + (chore.effort || 1), 0) || 0;
    } catch (error) {
      console.error('Error calculating weekly effort points:', error);
      return 0;
    }
  };

  const showSuccessPopupWithData = async (pointsEarned: number) => {
    // Calculate weekly total after a short delay to ensure the chore is marked as completed
    setTimeout(async () => {
      const weeklyTotal = await calculateWeeklyEffortPoints();
      
      setPopupData({ points: pointsEarned, weeklyTotal });
      setShowSuccessPopup(true);
      
      // Animate popup in
      Animated.parallel([
        Animated.spring(popupScaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(popupOpacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      
      // Auto-hide after 3 seconds
      setTimeout(() => {
        Animated.parallel([
          Animated.spring(popupScaleAnim, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.timing(popupOpacityAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setShowSuccessPopup(false);
          setPopupData(null);
        });
      }, 3000);
    }, 200); // Small delay to ensure completion is processed
  };

  const handleToggleChoreStatus = async (recurringChoreId: string, completed: boolean) => {
    try {
      // Get the chore to find its effort points
      const chore = recurringChores.find(c => c.id === recurringChoreId);
      const effortPoints = chore?.effort || 1;
      
      await toggleRecurringCompletion(recurringChoreId, completed);
      
      // Refresh the chores data first
      if (chorespaceId) {
        await fetchRecurringChores(chorespaceId);
      }
      
      // Show success popup if completing a chore
      if (completed && chore) {
        showSuccessPopupWithData(effortPoints);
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
      if (chorespaceId) {
        await fetchRecurringChores(chorespaceId);
      }
    } finally {
      setRefreshing(false);
    }
  };

  console.log('🎨 ChoresScreen render complete:', { 
    totalTime: performance.now() - startTime 
  });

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
          {/* Progress Counter */}
          <View style={styles.progressCard}>
            <View style={styles.progressRingWrapper}>
              {(() => {
                const size = 88;
                const strokeWidth = 10;
                const center = size / 2;
                const radius = center - strokeWidth / 2;
                const circumference = 2 * Math.PI * radius;
                const dash = circumference * progress;
                return (
                  <Svg width={size} height={size}>
                    <Circle
                      cx={center}
                      cy={center}
                      r={radius}
                      stroke="#cfd8e3"
                      strokeWidth={strokeWidth}
                      fill="none"
                    />
                    <Circle
                      cx={center}
                      cy={center}
                      r={radius}
                      stroke={colors.success?.main || '#4CAF50'}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={`${dash}, ${circumference}`}
                      rotation="-90"
                      origin={`${center}, ${center}`}
                      fill="none"
                    />
                  </Svg>
                );
              })()}
              <View style={styles.progressCenterText}> 
                <Text style={styles.progressFractionText}>
                  <Text style={styles.progressCurrentText}>{completedCount}</Text>
                  /
                  <Text style={styles.progressTotalText}>{totalCount}</Text>
                </Text>
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.progressHeadline}>
                You've done {completedCount}/{totalCount} assigned chores!{' '}
                <Ionicons name="checkmark-circle" size={16} color={colors.success?.main || '#4CAF50'} />
              </Text>
            </View>
          </View>
          {/* Unified recurrence filter (All / Daily / Weekly / Monthly) */}
          <View style={{ flexDirection: 'row', marginBottom: 20, marginTop: 20, gap: 8 }}>
            {recurrenceOptions.map((opt) => {
              const isSelected = selectedRecurrence === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 0,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: isSelected ? colors.primary.dark : colors.background.default,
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
          </View>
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
        <SectionList
          sections={[{ title: 'All', data: recurrenceSortedChores }]}
          renderItem={({ item }) => <ChoreItem key={item.id} item={item} onToggle={handleToggleChoreStatus} />}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={{ paddingBottom: 20 }}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderSectionHeader={() => null}
          ListEmptyComponent={
            filteredChores.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#aaa', marginTop: 40 }}>No chores found.</Text>
            ) : null
          }
        />
      </View>
      
      {/* Success Popup */}
      {showSuccessPopup && popupData && (
        <Animated.View
          style={[
            styles.popupOverlay,
            {
              opacity: popupOpacityAnim,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.popupContainer,
              {
                transform: [{ scale: popupScaleAnim }],
              },
            ]}
          >
            <View style={styles.popupContent}>
              <Text style={styles.popupTitle}>Great job! 🎉</Text>
              <Text style={styles.popupMessage}>
                You earned <Text style={styles.popupHighlight}>{popupData.points} effort point{popupData.points > 1 ? 's' : ''}</Text>
              </Text>
              <Text style={styles.popupSubtext}>
                Weekly total: <Text style={styles.popupHighlight}>{popupData.weeklyTotal} points</Text>
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      )}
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
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.default,
    borderRadius: 16,
    padding: 14,
    marginTop: 0,
    marginBottom: 0,
  },
  progressRingWrapper: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressFractionText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14,
    color: colors.primary.dark,
  },
  progressCurrentText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    color: colors.text.primary,
  },
  progressTotalText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 14,
    color: colors.text.primary,
  },
  progressHeadline: {
    fontFamily: 'Outfit-Medium',
    fontSize: 18,
    color: colors.text.secondary,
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
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  titleRow: {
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
  recurrenceLabel: {
    fontSize: 12,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    opacity: 0.8,
  },
  completedChoreTitle: {
    textDecorationLine: 'line-through',
    color: colors.primary.dark,
  },
  doneButton: {
    padding: 0,
  },
  completedDoneButton: {
    // Additional styles for completed state if needed
  },
  doneButtonContainer: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    overflow: 'visible',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.21,
    shadowRadius: 0,
    elevation: 2,
  },
  fillOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    opacity: 1,
  },
  doneText: {
    color: 'white',
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.bold,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: typography.lineHeight.xs,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  sparkleContainer: {
    position: 'absolute',
    top: -25,
    left: -25,
    right: -25,
    bottom: -25,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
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
  popupOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  popupContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    maxWidth: 300,
  },
  popupContent: {
    alignItems: 'center',
  },
  popupTitle: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 12,
    textAlign: 'center',
  },
  popupMessage: {
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginBottom: 8,
    textAlign: 'center',
  },
  popupSubtext: {
    fontSize: 14,
    fontFamily: 'Outfit-Regular',
    color: colors.text.secondary,
    textAlign: 'center',
  },
  popupHighlight: {
    fontFamily: 'Outfit-Bold',
    color: colors.primary.main,
  },
});

export default ChoresScreen; 