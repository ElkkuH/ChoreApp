import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, Platform } from 'react-native';
import { colors } from '../../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../config/supabase';
import AddChoreModal from '../../components/AddChoreModal';

interface RoutineChore {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  description?: string;
  effort: number;
  category: string;
  day_of_week?: number;
  day_of_month?: number;
  time_of_day?: string;
  assigned_to: string;
  assigned_user_name?: string;
}

const RoutineScreen = () => {
  const navigation = useNavigation();
  const { recurringChores, chorespaceId, userId, fetchRecurringChores, chorespaceDetails } = useApp();
  const [routines, setRoutines] = useState<RoutineChore[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [routineToDelete, setRoutineToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isAddChoreModalVisible, setIsAddChoreModalVisible] = useState(false);
  const [selectedFrequency, setSelectedFrequency] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Fetch recurring chores when component mounts
  useEffect(() => {
    console.log('RoutineScreen: chorespaceId:', chorespaceId);
    if (chorespaceId) {
      fetchRecurringChores(chorespaceId, userId || '');
    }
  }, [chorespaceId]);

  // Convert recurring chores to routine format
  useEffect(() => {
    console.log('RoutineScreen: recurringChores received:', recurringChores);
    console.log('RoutineScreen: recurringChores length:', recurringChores.length);
    
    if (recurringChores.length > 0) {
      console.log('RoutineScreen: First recurring chore:', recurringChores[0]);
    }
    
    const convertChoresWithUserInfo = async () => {
      const convertedRoutines = await Promise.all(
        recurringChores.map(async (chore: any) => {
          console.log('RoutineScreen: Processing chore:', chore);
          console.log('RoutineScreen: Available columns:', Object.keys(chore));
          
          // Handle both possible column names
          const recurringType = chore.recurring_type || chore.recurrence_pattern;
          console.log('RoutineScreen: Recurring type:', recurringType);
          
          // Fetch user information for the assigned user
          let assignedUserName = 'Unknown';
          if (chore.assigned_to) {
            try {
              console.log('Fetching user info for:', chore.assigned_to);
              
              // Get user info directly from chorespace_members view
              const { data: memberData, error: memberError } = await supabase
                .from('chorespace_members')
                .select('user_id, first_name, last_name, email')
                .eq('user_id', chore.assigned_to)
                .single();
              
              console.log('Member data result:', { memberData, memberError });
              
              if (memberData && !memberError) {
                const fullName = `${memberData.first_name || ''} ${memberData.last_name || ''}`.trim();
                if (fullName) {
                  assignedUserName = fullName;
                } else if (memberData.email) {
                  assignedUserName = memberData.email;
                }
              }
            } catch (error) {
              console.log('Error fetching user info:', error);
            }
          }
          
          return {
            id: chore.id,
            title: chore.title,
            description: chore.description,
            frequency: recurringType as 'daily' | 'weekly' | 'monthly',
            effort: chore.effort,
            category: chore.category,
            day_of_week: chore.day_of_week,
            day_of_month: chore.day_of_month,
            time_of_day: chore.time_of_day,
            assigned_to: chore.assigned_to,
            assigned_user_name: assignedUserName
          };
        })
      );
      
      console.log('RoutineScreen: Converted routines:', convertedRoutines);
      setRoutines(convertedRoutines);
    };
    
    convertChoresWithUserInfo();
  }, [recurringChores]);

  const getChoresByFrequency = (frequency: 'daily' | 'weekly' | 'monthly'): Array<{ type: 'chore' | 'empty'; data: RoutineChore | null }> => {
    const chores = routines.filter(chore => chore.frequency === frequency);
    const maxSlots = chorespaceDetails?.max_recurring_chores_per_type || 3;
    
    // Create array with actual chores + empty slots
    const slots: Array<{ type: 'chore' | 'empty'; data: RoutineChore | null }> = [];
    
    // Add actual chores (up to maxSlots)
    for (let i = 0; i < Math.min(chores.length, maxSlots); i++) {
      slots.push({ type: 'chore' as const, data: chores[i] });
    }
    
    // Add empty slots
    for (let i = chores.length; i < maxSlots; i++) {
      slots.push({ type: 'empty' as const, data: null });
    }
    
    return slots;
  };

  const createDeletePolicy = async () => {
    try {
      console.log('Attempting to create DELETE policy for chores table...');
      
      const { error } = await supabase.rpc('exec_sql', {
        sql: `
          CREATE POLICY IF NOT EXISTS "Users can delete chores in their chorespaces"
          ON chores FOR DELETE
          USING (
            chorespace_id IN (
              SELECT chorespace_id 
              FROM chorespaces_users 
              WHERE user_id = auth.uid()
            )
          );
        `
      });
      
      console.log('Create DELETE policy result:', { error });
      
      if (error) {
        console.error('Failed to create DELETE policy:', error);
      } else {
        console.log('DELETE policy created successfully');
      }
    } catch (error) {
      console.error('Error creating DELETE policy:', error);
    }
  };

  const handleDeleteRoutine = (routineId: string, routineTitle: string) => {
    console.log('Attempting to delete routine:', routineId, routineTitle);
    console.log('Current user ID:', userId);
    console.log('Current chorespace ID:', chorespaceId);
    
    if (Platform.OS === 'web') {
      // Use custom modal for web
      setRoutineToDelete({ id: routineId, title: routineTitle });
      setShowDeleteModal(true);
    } else {
      // Use Alert for mobile
      Alert.alert(
        'Delete Routine',
        `Are you sure you want to delete "${routineTitle}"? This will remove it from your recurring chores.`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => performDelete(routineId, routineTitle),
          },
        ]
      );
    }
  };

  const performDelete = async (routineId: string, routineTitle: string) => {
    try {
      console.log('Delete confirmed, executing delete for routine ID:', routineId);
      
      // First, let's check if we can see the routine we're trying to delete
      const { data: checkData, error: checkError } = await supabase
        .from('recurring_chores')
        .select('*')
        .eq('id', routineId)
        .single();
      
      console.log('Check routine exists:', { checkData, checkError });
      
      // Check if there are any related chores
      const { data: relatedChores, error: selectError } = await supabase
        .from('chores')
        .select('id, title')
        .eq('recurring_chore_id', routineId);
      
      console.log('Related chores found:', { relatedChores, selectError });
      
      if (relatedChores && relatedChores.length > 0) {
        console.log(`Found ${relatedChores.length} related chores that need to be deleted first`);
        
        // Try to delete related chores first
        const { error: deleteChoresError } = await supabase
          .from('chores')
          .delete()
          .eq('recurring_chore_id', routineId);
        
        console.log('Delete related chores result:', { deleteChoresError });
        
        if (deleteChoresError) {
          console.error('Failed to delete related chores:', deleteChoresError);
          Alert.alert('Error', `Cannot delete routine because there are related chores. Please delete the related chores first.`);
          return;
        }
      }
      
      // Now try to delete the recurring chore
      console.log('Attempting to delete recurring chore directly...');
      
      const { data, error } = await supabase
        .from('recurring_chores')
        .delete()
        .eq('id', routineId)
        .select();

      console.log('Delete result:', { data, error });

      if (error) {
        console.error('Error deleting routine:', error);
        console.error('Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        Alert.alert('Error', `Failed to delete routine: ${error.message}`);
        return;
      }

      console.log('Routine deleted successfully, refreshing list...');
      
      // Refresh the list
      if (chorespaceId) {
        await fetchRecurringChores(chorespaceId, userId || '');
      }
    } catch (error) {
      console.error('Error deleting routine:', error);
      Alert.alert('Error', 'Failed to delete routine. Please try again.');
    }
  };

  const getFrequencyLabel = (frequency: string, day_of_week?: number, day_of_month?: number) => {
    switch (frequency) {
      case 'daily':
        return 'Daily';
      case 'weekly':
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return `Weekly (${days[day_of_week || 0]})`;
      case 'monthly':
        return `Monthly (Day ${day_of_month || 1})`;
      default:
        return frequency;
    }
  };

  const getEffortLabel = (effort: number) => {
    switch (effort) {
      case 1:
        return 'Easy';
      case 2:
        return 'Medium';
      case 3:
        return 'Hard';
      default:
        return 'Easy';
    }
  };

  const handleAddChore = (frequency: 'daily' | 'weekly' | 'monthly') => {
    setSelectedFrequency(frequency);
    setIsAddChoreModalVisible(true);
  };

  const handleChoreAdded = async () => {
    // Refresh the recurring chores list
    if (chorespaceId && userId) {
      await fetchRecurringChores(chorespaceId, userId);
    }
    setIsAddChoreModalVisible(false);
  };

  const ChoreItem = ({ slot, frequency }: { slot: { type: 'chore' | 'empty'; data: RoutineChore | null }; frequency: 'daily' | 'weekly' | 'monthly' }) => {
    if (slot.type === 'empty') {
      return (
        <TouchableOpacity 
          style={styles.emptySlot}
          onPress={() => handleAddChore(frequency)}
        >
          <Ionicons name="add-circle-outline" size={32} color={colors.primary.main} />
          <Text style={styles.emptySlotText}>Add Routine</Text>
        </TouchableOpacity>
      );
    }

    const chore = slot.data!;
    return (
      <View style={styles.choreItem}>
        <View style={styles.choreContent}>
          <View style={styles.choreHeader}>
            <Text style={styles.choreTitle}>{chore.title}</Text>
            <TouchableOpacity
              style={styles.deleteIconButton}
              onPress={() => handleDeleteRoutine(chore.id, chore.title)}
            >
              <Ionicons name="trash-outline" size={20} color="#e74c3c" />
            </TouchableOpacity>
          </View>
          
          {chore.description && (
            <Text style={styles.choreDescription}>{chore.description}</Text>
          )}
          
          <View style={styles.choreDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="calendar-outline" size={16} color={colors.primary.main} />
              <Text style={styles.detailText}>
                {getFrequencyLabel(chore.frequency, chore.day_of_week, chore.day_of_month)}
              </Text>
            </View>
            
            <View style={styles.detailItem}>
              <Ionicons name="fitness-outline" size={16} color={colors.primary.main} />
              <Text style={styles.detailText}>{getEffortLabel(chore.effort)}</Text>
            </View>
            
            <View style={styles.detailItem}>
              <Ionicons name="pricetag-outline" size={16} color={colors.primary.main} />
              <Text style={styles.detailText}>{chore.category}</Text>
            </View>
            
            <View style={styles.detailItem}>
              <Ionicons name="person-outline" size={16} color={colors.primary.main} />
              <Text style={styles.detailText}>{chore.assigned_user_name}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const RoutineSection = ({ 
    title, 
    frequency, 
    icon 
  }: { 
    title: string; 
    frequency: 'daily' | 'weekly' | 'monthly';
    icon: keyof typeof Ionicons.glyphMap;
  }) => {
    const slots = getChoresByFrequency(frequency);
    
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name={icon} size={24} color={colors.primary.main} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View style={styles.choresList}>
          {slots.map((slot, index) => (
            <ChoreItem key={`${frequency}-${index}`} slot={slot} frequency={frequency} />
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <View>
          <View style={styles.header}>
            <Text style={styles.title}>Routines</Text>
          </View>
        </View>

        <ScrollView style={styles.content}>
          <RoutineSection 
            title="Daily Routines" 
            frequency="daily"
            icon="sunny-outline"
          />
          <RoutineSection 
            title="Weekly Routines" 
            frequency="weekly"
            icon="calendar-outline"
          />
          <RoutineSection 
            title="Monthly Routines" 
            frequency="monthly"
            icon="calendar-number-outline"
          />
        </ScrollView>

        {/* Custom Delete Modal for Web */}
        <Modal
          visible={showDeleteModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Delete Routine</Text>
              <Text style={styles.modalMessage}>
                Are you sure you want to delete "{routineToDelete?.title}"? This will remove it from your recurring chores.
              </Text>
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowDeleteModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.deleteButton]}
                  onPress={() => {
                    if (routineToDelete) {
                      performDelete(routineToDelete.id, routineToDelete.title);
                      setShowDeleteModal(false);
                    }
                  }}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Add Chore Modal */}
        <AddChoreModal
          isVisible={isAddChoreModalVisible}
          onClose={() => setIsAddChoreModalVisible(false)}
          chorespaceId={chorespaceId || ''}
          createdBy={userId || ''}
          onChoreAdded={handleChoreAdded}
          defaultRecurringType={selectedFrequency}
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
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
    //paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginLeft: 8,
  },
  choresList: {
    backgroundColor: colors.background.default,
    borderRadius: 16,
    padding: 12,
  },
  choreItem: {
    backgroundColor: colors.background.default,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  choreContent: {
    // flex: 1, // Removed as per new ChoreItem structure
  },
  choreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  choreTitle: {
    fontSize: 18,
    fontFamily: 'Outfit-SemiBold',
    color: colors.primary.dark,
    flex: 1,
  },
  deleteIconButton: {
    padding: 4,
  },
  choreDescription: {
    fontSize: 14,
    fontFamily: 'Outfit-Regular',
    color: colors.text.secondary,
    marginBottom: 8,
  },
  choreDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.default,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  detailText: {
    fontSize: 13,
    fontFamily: 'Outfit-Regular',
    color: colors.text.secondary,
    marginLeft: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: colors.background.default,
    borderRadius: 16,
    margin: 20,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginTop: 16,
  },
  emptyStateMessage: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: colors.background.paper,
    borderRadius: 12,
    padding: 24,
    width: '80%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    gap: 12,
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.background.default,
    borderWidth: 1,
    borderColor: colors.primary.main,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Outfit-SemiBold',
    color: colors.primary.main,
  },
  deleteButton: {
    backgroundColor: '#e74c3c',
  },
  deleteButtonText: {
    fontSize: 16,
    fontFamily: 'Outfit-SemiBold',
    color: '#ffffff',
  },
  emptySlot: {
    backgroundColor: colors.background.default,
    borderRadius: 12,
    padding: 24,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: colors.primary.main,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  emptySlotText: {
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.main,
    marginTop: 8,
  },
});

export default RoutineScreen; 