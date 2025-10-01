import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Dimensions, Switch, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { supabase } from '../config/supabase';
import { commonChores } from '../assets/commonChores';
import { getChoreIcon } from './getChoreIcon';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { simulateDayChange } from '../utils/simulateDayChange';
import { useApp } from '../context/AppContext';

type RecurringType = 'daily' | 'weekly' | 'monthly' | null;

interface AddChoreModalProps {
  isVisible: boolean;
  onClose: () => void;
  chorespaceId: string;
  createdBy: string;
  onChoreAdded?: () => void;
  initialChoreTitle?: string;
  initialStep?: number;
  defaultRecurringType?: 'daily' | 'weekly' | 'monthly';
}

const getCategoryTitle = (category: string) => {
  switch (category) {
    case 'kitchen':
      return 'Kitchen';
    case 'bathroom':
      return 'Bathroom';
    case 'living':
      return 'Living Room';
    case 'bedroom':
      return 'Bedroom';
    case 'general':
      return 'General';
    default:
      return category;
  }
};

export const getNextDueDate = (recurringType: RecurringType, dayOfWeek?: number, dayOfMonth?: number): Date => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  switch (recurringType) {
    case 'daily':
      return tomorrow;

    case 'weekly':
      if (dayOfWeek === undefined) return tomorrow;
      const nextWeekday = new Date(now);
      const daysUntilNext = (dayOfWeek - now.getDay() + 7) % 7;
      nextWeekday.setDate(nextWeekday.getDate() + (daysUntilNext || 7));
      return nextWeekday;

    case 'monthly':
      if (dayOfMonth === undefined) return tomorrow;
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      nextMonth.setDate(dayOfMonth);
      return nextMonth;

    default:
      return tomorrow;
  }
};

const AddChoreModal: React.FC<AddChoreModalProps> = ({
  isVisible,
  onClose,
  chorespaceId,
  createdBy,
  onChoreAdded,
  initialChoreTitle,
  initialStep,
  defaultRecurringType,
}) => {
  const { addChore, checkRecurringChoreLimit } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChore, setSelectedChore] = useState<string | null>(initialChoreTitle ?? null);
  const [currentStep, setCurrentStep] = useState(initialStep ?? 1);
  const [effort, setEffort] = useState(1);
  const [isCompleted, setIsCompleted] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [lastEffortValue, setLastEffortValue] = useState(effort);
  const insets = useSafeAreaInsets();
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('general');
  const [isRecurring, setIsRecurring] = useState(defaultRecurringType ? true : false);
  const [recurringType, setRecurringType] = useState<RecurringType>(defaultRecurringType || null);
  const [dayOfWeek, setDayOfWeek] = useState<number>(new Date().getDay());
  const [dayOfMonth, setDayOfMonth] = useState<number>(new Date().getDate());
  const [isLimitReached, setIsLimitReached] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setSearchQuery('');
      setSelectedChore(initialChoreTitle ?? null);
      setCurrentStep(initialStep ?? 1);
      setEffort(1);
      setIsCompleted(true);
      setExpandedCategories({});
    }
  }, [isVisible, initialChoreTitle, initialStep]);

  // Check recurring chore limit when recurringType changes
  useEffect(() => {
    const checkLimit = async () => {
      if (isRecurring && recurringType && chorespaceId && checkRecurringChoreLimit) {
        const canAdd = await checkRecurringChoreLimit(chorespaceId, recurringType);
        setIsLimitReached(!canAdd);
      } else {
        setIsLimitReached(false);
      }
    };
    
    checkLimit();
  }, [isRecurring, recurringType, chorespaceId, checkRecurringChoreLimit]);

  const handleClose = () => {
    setSearchQuery('');
    setSelectedChore(null);
    setCurrentStep(1);
    setEffort(1);
    setIsCompleted(true);
    setExpandedCategories({});
    onClose();
  };

  const handleChoreSelect = (title: string) => {
    setSelectedChore(title);
    setCurrentStep(2);
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const filteredChores = commonChores.filter(chore => 
    chore.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSliderChange = (value: number) => {
    setEffort(value);
    // Trigger haptic feedback when the value changes to a new whole number
    if (value !== lastEffortValue) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLastEffortValue(value);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDueDate(selectedDate);
    }
  };

  const renderSearchResults = () => {
    if (!searchQuery.trim()) {
      return null;
    }

    if (filteredChores.length === 0) {
      return (
        <TouchableOpacity
          style={styles.customChoreOption}
          onPress={() => handleChoreSelect(searchQuery)}
        >
          <View style={styles.customChoreContent}>
            <Ionicons name="add-circle-outline" size={24} color={colors.primary.dark} />
            <Text style={styles.customChoreText}>Add "{searchQuery}" as custom chore</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={colors.primary.dark} />
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.searchResults}>
        {filteredChores.map((chore) => (
          <TouchableOpacity
            key={chore.title}
            style={styles.searchResultItem}
            onPress={() => handleChoreSelect(chore.title)}
          >
            <Ionicons name={getChoreIcon(chore.category)} size={24} color={colors.primary.dark} />
            <Text style={styles.searchResultText}>{chore.title}</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.primary.dark} />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const handleSubmitChore = async () => {
    if (!selectedChore) return;

    // Check if limit is reached for recurring chores
    if (isRecurring && isLimitReached) {
      Alert.alert(
        'Limit Reached',
        `You have reached the maximum number of ${recurringType} recurring chores allowed.`,
        [{ text: 'OK' }]
      );
      return;
    }

    // Find the category for the selected chore, or use 'general' for custom chores
    let category = 'general';
    const found = commonChores.find(chore => chore.title === selectedChore);
    if (found) {
      category = found.category;
    }

    try {
      if (isRecurring) {
        // Create recurring chore template - the trigger will create the first chore
        // Auto-derive scheduling day values (no manual selection UI)
        const autoDayOfWeek = new Date().getDay();
        const autoDayOfMonth = new Date().getDate();

        const { error: recurringError } = await supabase
          .from('recurring_chores')
          .insert({
            chorespace_id: chorespaceId,
            title: selectedChore,
            description: description.trim(),
            category,
            effort,
            assigned_to: createdBy,
            recurrence_pattern: recurringType,
            day_of_week: recurringType === 'weekly' ? autoDayOfWeek : null,
            day_of_month: recurringType === 'monthly' ? autoDayOfMonth : null,
          });

        if (recurringError) {
          console.error('Error creating recurring chore template:', recurringError);
          throw recurringError;
        }
      } else {
        // Insert into chores table
        const choreData: any = {
          title: selectedChore,
          chorespace_id: chorespaceId,
          status: isCompleted ? 'completed' : 'pending',
          assigned_to: createdBy,
          effort: effort,
          completed_at: isCompleted ? new Date().toISOString() : null,
          category: category
        };
        if (!isCompleted && dueDate) {
          choreData.due_date = dueDate.toISOString();
        }
        const { error } = await supabase
          .from('chores')
          .insert([choreData]);
        if (error) throw error;
      }
      handleClose();
      onChoreAdded?.();
    } catch (error) {
      console.error('Error adding chore:', error);
    }
  };

  const getEffortLabel = (value: number) => {
    switch (value) {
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

  const getEffortColor = () => colors.primary.main;
  const getEffortBgColor = () => colors.primary.light;
  const getEffortIconColor = () => colors.primary.main;

  const renderChoreItem = (chore: typeof commonChores[0]) => (
    <TouchableOpacity
      key={chore.title}
      style={[
        styles.choreItem,
        selectedChore === chore.title && styles.selectedChoreItem
      ]}
      onPress={() => handleChoreSelect(chore.title)}
    >
      {/* <Ionicons name={getChoreIcon(chore.category)} size={24} color={colors.primary.dark} /> */}
      <Text style={styles.choreTitle}>{chore.title}</Text>
      {/* <Ionicons 
        name={selectedChore === chore.title ? "checkmark-circle" : "add-circle-outline"} 
        size={24} 
        color={selectedChore === chore.title ? colors.primary.main : colors.primary.dark} 
      /> */}
    </TouchableOpacity>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={styles.stepOneContainer}>
            <View style={styles.searchContainer}>
              <View style={styles.searchInputContainer}>
                <Ionicons name="search" size={24} color="#999" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search for a chore..."
                  placeholderTextColor="#999"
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
              {searchQuery.length > 0 && (
                <ScrollView 
                  style={styles.searchResultsContainer}
                  contentContainerStyle={styles.searchResultsContent}
                  showsVerticalScrollIndicator={true}
                >
                  {filteredChores.length === 0 ? (
                    <TouchableOpacity
                      style={styles.customChoreOption}
                      onPress={() => handleChoreSelect(searchQuery)}
                    >
                      <View style={styles.customChoreContent}>
                        <Ionicons name="add-circle-outline" size={24} color={colors.primary.dark} />
                        <Text style={styles.customChoreText}>Add "{searchQuery}" as custom chore</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={24} color={colors.primary.dark} />
                    </TouchableOpacity>
                  ) : (
                    filteredChores.map((chore) => (
                      <TouchableOpacity
                        key={chore.title}
                        style={styles.searchResultItem}
                        onPress={() => handleChoreSelect(chore.title)}
                      >
                        <Ionicons name={getChoreIcon(chore.category)} size={24} color={colors.primary.dark} />
                        <Text style={styles.searchResultText}>{chore.title}</Text>
                        <Ionicons name="chevron-forward" size={24} color={colors.primary.dark} />
                      </TouchableOpacity>
                    ))
                  )}
                </ScrollView>
              )}
            </View>

            {searchQuery.length === 0 && (
              <>
                <View style={styles.divider} />
                <Text style={styles.sectionTitle}>Common Chores</Text>
                <ScrollView 
                  style={styles.choresList}
                  contentContainerStyle={styles.choresListContent}
                  showsVerticalScrollIndicator={true}
                >
                  {Object.entries(groupedChores).map(([category, chores]) => (
                    <View key={category} style={styles.categorySection}>
                      <TouchableOpacity 
                        style={styles.categoryHeader}
                        onPress={() => toggleCategory(category)}
                      >
                        <View style={styles.categoryHeaderContent}>
                          <Ionicons name={getChoreIcon(category)} size={20} color={colors.primary.dark} />
                          <Text style={styles.categoryTitle}>{getCategoryTitle(category)}</Text>
                        </View>
                        <Ionicons 
                          name={expandedCategories[category] ? "chevron-up" : "chevron-down"} 
                          size={20} 
                          color={colors.primary.dark} 
                        />
                      </TouchableOpacity>
                      {expandedCategories[category] && (
                        <View style={styles.categoryContent}>
                          {chores.map(renderChoreItem)}
                        </View>
                      )}
                    </View>
                  ))}
                </ScrollView>
              </>
            )}
          </View>
        );
      case 2:
        return (
          <View style={styles.effortContainer}>
            <View style={styles.effortContent}>
              <View style={styles.selectedChoreContainer}>
                <Text style={styles.selectedChoreLabel}>Selected Chore:</Text>
                <Text style={styles.selectedChoreName}>{selectedChore}</Text>
              </View>

              <Text style={styles.effortTitle}>Set Effort Level</Text>
              <Text style={styles.effortSubtitle}>How much effort does this chore require?</Text>
              
              <View style={styles.sliderContainer}>
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabel}>Low</Text>
                  <Text style={styles.sliderLabel}>Medium</Text>
                  <Text style={styles.sliderLabel}>High</Text>
                </View>
                <View style={{ position: 'relative', width: '100%', height: 24, justifyContent: 'center' }}>
                  <LinearGradient
                    colors={['rgb(255 207 0)', 'rgb(255 140 100)', 'rgb(186 75 75)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ position: 'absolute', left: 0, right: 0, top: 7, height: 10, borderRadius: 5 }}
                  />
                  <Slider
                    style={styles.slider}
                    minimumValue={1}
                    maximumValue={3}
                    step={1}
                    value={effort}
                    onValueChange={handleSliderChange}
                    minimumTrackTintColor="transparent"
                    maximumTrackTintColor="transparent"
                    thumbTintColor={colors.grey[900]}
                  />
                </View>
                <View style={styles.sliderValueContainerNew}>
                  <Ionicons 
                    name={getEffortIcon(effort)} 
                    size={32} 
                    color={colors.grey[600]} 
                  />
                  <Text style={styles.sliderValueTextNew}>
                    {getEffortLabel(effort)}
                  </Text>
                </View>
              </View>
              
              { !isCompleted && (
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 15, fontFamily: 'Outfit-Medium', color: colors.primary.dark, marginBottom: 8, marginLeft: 2 }}>Due date (optional):</Text>
                  {Platform.OS === 'web' ? (
                    <input
                      type="date"
                      value={dueDate ? dueDate.toISOString().split('T')[0] : ''}
                      onChange={e => setDueDate(e.target.value ? new Date(e.target.value) : null)}
                      style={{
                        fontSize: 16,
                        padding: 10,
                        borderRadius: 8,
                        border: '1px solid #ccc',
                        marginTop: 8,
                        width: '100%',
                        fontFamily: 'Outfit-Medium',
                        color: colors.primary.dark,
                        background: colors.background.default,
                      }}
                    />
                  ) : (
                    <>
                      <TouchableOpacity
                        style={{
                          backgroundColor: colors.background.default,
                          borderRadius: 10,
                          paddingVertical: 12,
                          paddingHorizontal: 18,
                          alignItems: 'center',
                          borderWidth: 1,
                          borderColor: colors.primary.light,
                        }}
                        onPress={() => setShowDatePicker(true)}
                      >
                        <Text style={{ color: colors.primary.dark, fontFamily: 'Outfit-Medium', fontSize: 16 }}>
                          {dueDate ? dueDate.toLocaleDateString() : 'Select due date'}
                        </Text>
                      </TouchableOpacity>
                      {showDatePicker && (
                        <DateTimePicker
                          value={dueDate || new Date()}
                          mode="date"
                          display="default"
                          onChange={handleDateChange}
                        />
                      )}
                    </>
                  )}
                </View>
              )}

              {/* Recurring Chore Switch and Options */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 15, fontFamily: 'Outfit-Medium', color: colors.primary.dark, marginBottom: 8, marginLeft: 2 }}>
                  Recurring Chore:
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Switch
                    value={isRecurring}
                    onValueChange={setIsRecurring}
                    thumbColor={isRecurring ? colors.primary.main : '#ccc'}
                    trackColor={{ false: '#ccc', true: colors.primary.light }}
                  />
                  <Text style={{ marginLeft: 10, color: colors.primary.dark, fontFamily: 'Outfit-Regular', fontSize: 16 }}>
                    {isRecurring ? 'Yes' : 'No'}
                  </Text>
                </View>
                {isRecurring && (
                  <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                    {['daily', 'weekly', 'monthly'].map(type => (
                      <TouchableOpacity
                        key={type}
                        style={{
                          backgroundColor: recurringType === type ? colors.primary.main : '#eee',
                          borderRadius: 8,
                          padding: 8,
                          marginRight: 8,
                        }}
                        onPress={() => setRecurringType(type as RecurringType)}
                      >
                        <Text style={{
                          color: recurringType === type ? '#fff' : colors.primary.dark,
                          fontFamily: 'Outfit-Medium'
                        }}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>

            <View style={styles.effortButtons}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => setCurrentStep(1)}
              >
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.submitButton, isLimitReached && styles.disabledButton]}
                onPress={handleSubmitChore}
                disabled={isLimitReached}
              >
                <Text style={[styles.submitButtonText, isLimitReached && styles.disabledButtonText]}>
                  {isLimitReached ? 'Limit Reached' : 'Add Chore'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  // Group chores by category
  const groupedChores = commonChores.reduce((acc, chore) => {
    if (!acc[chore.category]) {
      acc[chore.category] = [];
    }
    acc[chore.category].push(chore);
    return acc;
  }, {} as Record<string, typeof commonChores>);

  const handleAddChore = async () => {
    if (!title.trim()) return;

    try {
      if (!createdBy) throw new Error('No createdBy');
      if (!chorespaceId) throw new Error('No chorespaceId');

      if (isRecurring) {
        // Auto-derive scheduling day values (no manual selection UI)
        const autoDayOfWeek = new Date().getDay();
        const autoDayOfMonth = new Date().getDate();

        // Create recurring chore template
        const { error: recurringError } = await supabase
          .from('recurring_chores')
          .insert({
            title,
            description,
            assigned_to: createdBy,
            chorespace_id: chorespaceId,
            effort,
            category,
            recurrence_pattern: recurringType,
            day_of_week: recurringType === 'weekly' ? autoDayOfWeek : null,
            day_of_month: recurringType === 'monthly' ? autoDayOfMonth : null
          });

        if (recurringError) throw recurringError;

        // Trigger day change simulation to create the actual chore
        await simulateDayChange(chorespaceId);
      } else {
        // Create regular chore
        await addChore(title, createdBy);
      }

      onClose();
    } catch (error) {
      console.error('Error adding chore:', error);
      // Handle error
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={handleClose}
    >
      <View style={[styles.modalOverlay, { paddingTop: insets.top }]}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Chore</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.primary.dark} />
            </TouchableOpacity>
          </View>

          {renderStepContent()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.background.paper,
    paddingHorizontal: 20,
  },
  modalContent: {
    flex: 1,
    backgroundColor: colors.background.paper,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  modalTitle: {
    fontSize: 28,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  closeButton: {
    padding: 10,
    marginRight: -10,
  },
  stepOneContainer: {
    flex: 1,
  },
  searchContainer: {
    marginBottom: 0,
    maxHeight: '100%',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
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
  searchResultsContainer: {
    //maxHeight: 300,
    marginTop: 8,
    // overflow: 'scroll',
    // height: '100%',
  },
  searchResultsContent: {
    paddingBottom: 8,
  },
  searchResults: {
    backgroundColor: colors.background.default,
    borderRadius: 12,
    //borderWidth: 1,
    //borderColor: '#ddd',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    marginTop: 4,
    padding: 12,
    backgroundColor: colors.background.default,
    borderRadius: 12,
    // borderBottomWidth: 1,
    // borderBottomColor: '#f0f0f0',
  },
  searchResultText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginLeft: 12,
  },
  customChoreOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    //borderWidth: 1,
    //borderColor: '#ddd',
  },
  customChoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  customChoreText: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    marginLeft: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.primary.contrast,
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 15,
  },
  choresList: {
    flex: 1,
  },
  choresListContent: {
    paddingBottom: 40,
  },
  categorySection: {
    marginBottom: 12,
    backgroundColor: colors.background.default, // soft peach
    borderRadius: 24,
    padding: 18,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 0,
    paddingBottom: 0,
    backgroundColor: 'transparent',
    borderRadius: 0,
  },
  categoryHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark, // brown
    marginLeft: 8,
  },
  categoryContent: {
    marginTop: 20,
    paddingLeft: 0,
    gap: 8,
    marginBottom: 8,
  },
  choreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
    backgroundColor: '#FFEEDB', // much lighter peach
    borderRadius: 20,
    marginBottom: 0,
    marginTop: 0,
  },
  choreTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark, // brown
    marginLeft: 0,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ddd',
    color: '#666',
    textAlign: 'center',
    lineHeight: 30,
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    marginBottom: 8,
  },
  stepLabel: {
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: '#666',
  },
  activeStep: {
    opacity: 1,
  },
  activeStepText: {
    color: colors.primary.main,
    backgroundColor: colors.primary.light,
  },
  stepLine: {
    height: 2,
    flex: 1,
    backgroundColor: '#ddd',
    marginHorizontal: 10,
  },
  activeStepLine: {
    backgroundColor: colors.primary.main,
  },
  selectedChoreItem: {
    backgroundColor: colors.primary.light,
    //borderColor: colors.primary.main,
    //borderWidth: 1,
  },
  effortContainer: {
    flex: 1,
    padding: 20,
  },
  effortContent: {
    flex: 1,
  },
  selectedChoreContainer: {
    backgroundColor: colors.background.default,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  selectedChoreLabel: {
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginBottom: 4,
  },
  selectedChoreName: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  effortTitle: {
    fontSize: 20,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 8,
  },
  effortSubtitle: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    marginBottom: 30,
  },
  sliderContainer: {
    //marginVertical: 20,
    paddingHorizontal: 10,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sliderLabel: {
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
  },
  slider: {
    width: '100%',
    height: 24,
    // outline: '2px solid white',
  },
  sliderValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    backgroundColor: colors.primary.light,
    padding: 15,
    borderRadius: 12,
  },
  sliderValueContainerNew: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    backgroundColor: colors.background.default,
    padding: 15,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  sliderValueTextNew: {
    fontSize: 20,
    fontFamily: 'Outfit-Bold',
    color: colors.grey[600],
    marginLeft: 10,
  },
  effortButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    paddingTop: 20,
    // borderTopWidth: 1,
    // borderTopColor: '#f0f0f0',
  },
  backButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  submitButton: {
    flex: 1,
    backgroundColor: colors.secondary.dark,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  disabledButtonText: {
    color: '#666',
  },
});

export default AddChoreModal; 