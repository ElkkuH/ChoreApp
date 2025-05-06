import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Dimensions, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { supabase } from '../config/supabase';
import { commonChores } from '../assets/commonChores';
import { getChoreIcon } from './getChoreIcon';

interface AddChoreModalProps {
  isVisible: boolean;
  onClose: () => void;
  chorespaceId: string;
  createdBy: string;
  onChoreAdded?: () => void;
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

const AddChoreModal: React.FC<AddChoreModalProps> = ({
  isVisible,
  onClose,
  chorespaceId,
  createdBy,
  onChoreAdded
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChore, setSelectedChore] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [effort, setEffort] = useState(1);
  const [isCompleted, setIsCompleted] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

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

    // Find the category for the selected chore, or use 'general' for custom chores
    let category = 'general';
    const found = commonChores.find(chore => chore.title === selectedChore);
    if (found) {
      category = found.category;
    }

    try {
      const { error } = await supabase
        .from('chores')
        .insert([
          {
            title: selectedChore,
            chorespace_id: chorespaceId,
            status: isCompleted ? 'completed' : 'pending',
            assigned_to: createdBy,
            effort: effort,
            completed_at: isCompleted ? new Date().toISOString() : null,
            category: category
          }
        ]);

      if (error) throw error;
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
              
              <View style={styles.effortOptions}>
                {[1, 2, 3].map((value) => (
                  <TouchableOpacity
                    key={value}
                    style={[
                      styles.effortOption,
                      effort === value && { backgroundColor: getEffortBgColor(), borderColor: getEffortColor() }
                    ]}
                    onPress={() => setEffort(value)}
                  >
                    <Ionicons 
                      name={getEffortIcon(value)} 
                      size={32} 
                      color={getEffortIconColor()} 
                    />
                    <Text style={[
                      styles.effortOptionText,
                      effort === value && styles.selectedEffortOptionText
                    ]}>
                      {getEffortLabel(value)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={{ fontSize: 15, fontFamily: 'Outfit-Medium', color: colors.primary.dark, marginBottom: 6, marginLeft: 2, marginTop: 24 }}>Set chore as:</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4, marginBottom: 16 }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    borderTopLeftRadius: 10,
                    borderBottomLeftRadius: 10,
                    borderTopRightRadius: 0,
                    borderBottomRightRadius: 0,
                    borderWidth: 1,
                    borderRightWidth: 0,
                    borderColor: !isCompleted ? colors.primary.main : '#ccc',
                    backgroundColor: !isCompleted ? colors.primary.light : '#f2f2f2',
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                  activeOpacity={0.85}
                  onPress={() => setIsCompleted(false)}
                >
                  <Text style={{
                    color: !isCompleted ? colors.primary.main : '#aaa',
                    fontFamily: !isCompleted ? 'Outfit-Bold' : 'Outfit-Medium',
                    fontSize: 16,
                  }}>To Do</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    borderTopRightRadius: 10,
                    borderBottomRightRadius: 10,
                    borderTopLeftRadius: 0,
                    borderBottomLeftRadius: 0,
                    borderWidth: 1,
                    borderLeftWidth: 0,
                    borderColor: isCompleted ? colors.primary.main : '#ccc',
                    backgroundColor: isCompleted ? colors.primary.light : '#f2f2f2',
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                  activeOpacity={0.85}
                  onPress={() => setIsCompleted(true)}
                >
                  <Text style={{
                    color: isCompleted ? colors.primary.main : '#aaa',
                    fontFamily: isCompleted ? 'Outfit-Bold' : 'Outfit-Medium',
                    fontSize: 16,
                  }}>Done</Text>
                </TouchableOpacity>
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
                style={styles.submitButton}
                onPress={handleSubmitChore}
              >
                <Text style={styles.submitButtonText}>Add Chore</Text>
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

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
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
    backgroundColor: 'white',
  },
  modalContent: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
    marginBottom: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ddd',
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
    maxHeight: 300,
    marginTop: 8,
  },
  searchResultsContent: {
    paddingBottom: 8,
  },
  searchResults: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchResultText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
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
    borderWidth: 1,
    borderColor: '#ddd',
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
    backgroundColor: '#ddd',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 22,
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
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  categoryHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginLeft: 8,
  },
  categoryContent: {
    marginTop: 8,
    paddingLeft: 4,
  },
  choreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginBottom: 10,
  },
  choreTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginLeft: 12,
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
    borderColor: colors.primary.main,
    borderWidth: 1,
  },
  effortContainer: {
    flex: 1,
    padding: 20,
  },
  effortContent: {
    flex: 1,
  },
  selectedChoreContainer: {
    backgroundColor: colors.primary.light,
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
    fontSize: 20,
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
  effortOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  effortOption: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 20,
    paddingRight: 10,
    paddingLeft: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginHorizontal: 5,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedEffortOption: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.main,
  },
  effortOptionText: {
    marginTop: 8,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
  },
  selectedEffortOptionText: {
    color: colors.primary.dark,
    fontFamily: 'Outfit-Bold',
    fontSize: 13,
  },
  effortButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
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
    backgroundColor: colors.primary.main,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
  },
});

export default AddChoreModal; 