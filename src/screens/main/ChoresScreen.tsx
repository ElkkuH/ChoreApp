import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, Text, ScrollView, TouchableOpacity, RefreshControl, SectionList, Animated, Easing, Alert, Modal } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Chore } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getChoreIcon } from '../../components/getChoreIcon';
import { getRelativeDateLabel } from '../../utils/dateLabel';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chorespace: undefined;
  Chores: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Chores'>;

const ChoreItem: React.FC<{
  item: Chore;
  onToggle: (choreId: string, currentStatus: string) => void;
}> = ({ item, onToggle }) => {
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;
  const [isSlidingAway, setIsSlidingAway] = React.useState(false);
  const { colors } = require('../../theme'); // or useTheme if needed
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
    if (item.status === 'pending') {
      setIsSlidingAway(true);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 300, // slide right
          duration: 400,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        })
      ]).start(async () => {
        await onToggle(item.id, item.status);
      });
    } else {
      await onToggle(item.id, item.status);
    }
  };

  return (
    <Animated.View
      style={[
        styles.choreItem,
        { transform: [{ translateX: slideAnim }], opacity: opacityAnim }
      ]}
    >
      {(item.status === 'completed' || isSlidingAway) && (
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
          item.status === 'completed' && styles.completedChoreTitle
        ]}>
          {item.title}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons
          name={getEffortIcon(item.effort)}
          size={22}
          color={colors.primary.dark}
          style={{ marginRight: 8, opacity: 0.5 }}
        />
        <TouchableOpacity
          style={styles.checkButton}
          onPress={handleAnimatedToggle}
        >
          <Ionicons
            name={item.status === 'completed' || isSlidingAway ? "checkmark-circle" : "ellipse-outline"}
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
  const { userChores, addChore, userId, chorespaceId, fetchChores, updateChoreStatus } = useApp();
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [confirmUncompleteVisible, setConfirmUncompleteVisible] = useState(false);
  const [choreToUncomplete, setChoreToUncomplete] = useState<string | null>(null);

  const categoryOptions = [
    { label: 'All', value: 'all' },
    { label: 'Kitchen', value: 'kitchen' },
    { label: 'Bathroom', value: 'bathroom' },
    { label: 'Living Room', value: 'living' },
    { label: 'Bedroom', value: 'bedroom' },
    { label: 'General', value: 'general' },
  ];
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['all']);

  useEffect(() => {
    if (chorespaceId && userId) {
      fetchChores(chorespaceId, userId);
    }
  }, [chorespaceId, userId]);

  useEffect(() => {
    console.log('Chores updated:', userChores);
  }, [userChores]);

  // TEMP: Show all chores for debugging
  const myPendingChores = userChores;

  // Group completed chores by completed_at day
  const groupChoresByDay = (chores: Chore[]): { title: string; data: Chore[] }[] => {
    const groups: Record<string, Chore[]> = {};
    chores.forEach((chore: Chore) => {
      // Use completed_at for grouping, fallback to created_at if missing
      const dateObj = new Date(chore.completed_at || chore.created_at);
      const dateKey = dateObj.toDateString();
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(chore);
    });
    // Convert to SectionList format, sort by completed_at descending
    return Object.keys(groups)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .map(dateKey => ({
        title: getRelativeDateLabel(dateKey),
        data: groups[dateKey].sort((a, b) => {
          const aTime = a.completed_at ? new Date(a.completed_at).getTime() : new Date(a.created_at).getTime();
          const bTime = b.completed_at ? new Date(b.completed_at).getTime() : new Date(b.created_at).getTime();
          return bTime - aTime;
        })
      }));
  };

  const filteredPendingChores = userChores
    .filter(chore =>
      chore.status === 'pending' &&
      chore.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      (selectedCategories.includes('all') || selectedCategories.includes(chore.category))
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const filteredCompletedChores = userChores
    .filter(chore =>
      chore.status === 'completed' &&
      chore.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      (selectedCategories.includes('all') || selectedCategories.includes(chore.category))
    );

  const completedSections = groupChoresByDay(filteredCompletedChores);

  const handleAddChore = async () => {
    if (!searchQuery.trim()) return;

    try {
      if (!userId) throw new Error('No userId');
      await addChore(searchQuery, userId);
      setSearchQuery('');
    } catch (error) {
      console.error('Error adding chore:', error);
      // Handle error
    }
  };

  const handleToggleChoreStatus = async (choreId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    if (currentStatus === 'completed') {
      setChoreToUncomplete(choreId);
      setConfirmUncompleteVisible(true);
      return;
    }
    try {
      await updateChoreStatus(choreId, newStatus);
      if (chorespaceId && userId) {
        await fetchChores(chorespaceId, userId);
      }
    } catch (error) {
      console.error('Error toggling chore status:', error);
    }
  };

  const handleConfirmUncomplete = async () => {
    if (!choreToUncomplete) return;
    try {
      await updateChoreStatus(choreToUncomplete, 'pending');
      if (chorespaceId && userId) {
        await fetchChores(chorespaceId, userId);
      }
    } catch (error) {
      console.error('Error toggling chore status:', error);
    } finally {
      setConfirmUncompleteVisible(false);
      setChoreToUncomplete(null);
    }
  };

  const handleCancelUncomplete = () => {
    setConfirmUncompleteVisible(false);
    setChoreToUncomplete(null);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (chorespaceId && userId) {
        await fetchChores(chorespaceId, userId);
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
          {/* Category filter horizontal scrollable button list */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20, marginTop: 20 }} contentContainerStyle={{ flexDirection: 'row', gap: 8 }}>
            {categoryOptions.map((cat) => {
              const isSelected = selectedCategories.includes(cat.value);
              return (
                <TouchableOpacity
                  key={cat.value}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 0,
                    paddingHorizontal: 8,
                    borderRadius: 10,
                    backgroundColor: isSelected ? colors.primary.light : colors.background.paper,
                    borderWidth: 1,
                    borderColor: isSelected ? colors.primary.main : colors.primary.main,
                    minWidth: 60,
                    marginRight: 2,
                    height: 40,
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.85}
                  onPress={() => {
                    if (cat.value === 'all') {
                      setSelectedCategories(['all']);
                    } else {
                      let newSelected = selectedCategories.includes(cat.value)
                        ? selectedCategories.filter(c => c !== cat.value)
                        : [...selectedCategories.filter(c => c !== 'all'), cat.value];
                      if (newSelected.length === 0) newSelected = ['all'];
                      setSelectedCategories(newSelected);
                    }
                  }}
                >
                  <Text style={{ color: isSelected ? colors.primary.main : colors.primary.dark, fontFamily: 'Outfit-Medium', fontSize: 12 }}>{cat.label}</Text>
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
        <SectionList
          sections={completedSections}
          renderItem={({ item }) => <ChoreItem key={item.id} item={item} onToggle={handleToggleChoreStatus} />}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={{ paddingBottom: 20 }}
          stickySectionHeadersEnabled
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 6, marginLeft: 6 }}>
                <Ionicons name="time-outline" size={20} color={colors.primary.dark} style={{ marginRight: 8 }} />
                <Text style={[styles.sectionHeader, { fontSize: 22, marginTop: 8, marginBottom: 8 }]}>To Do</Text>
              </View>
              {filteredPendingChores.length > 0 ? (
                filteredPendingChores.map((item) => (
                  <ChoreItem key={item.id} item={item} onToggle={handleToggleChoreStatus} />
                ))
              ) : (
                <Text style={{ textAlign: 'center', color: colors.primary.main, marginTop: 16, fontFamily: 'Outfit-Medium', fontSize: 16 }}>
                  No pending chores, great job!
                </Text>
              )}
              {completedSections.length > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 0, marginLeft: 6 }}> 
                  <Ionicons name="checkmark-done-outline" size={20} color={colors.primary.dark} style={{ marginRight: 8 }} />
                  <Text style={[styles.sectionHeader, { fontSize: 22, marginTop: 8, marginBottom: 8 }]}>Completed</Text>
                </View>
              )}
            </>
          }
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.subHeaderContainer}>
              <Text style={[styles.sectionHeader, { marginTop: 0, marginBottom: 0 }]}>{title}</Text>
            </View>
          )}
          ListEmptyComponent={
            filteredPendingChores.length === 0 && filteredCompletedChores.length === 0 ? (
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
    backgroundColor: colors.background.default,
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
    backgroundColor: '#f9f9f9',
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