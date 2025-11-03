import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, Modal, ScrollView, Animated } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { analyzeImage } from '../services/ai';
import { Ionicons } from '@expo/vector-icons';
import { Surface, Button } from 'react-native-paper';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';
import { supabase } from '../config/supabase';
import * as FileSystem from 'expo-file-system';
import { commonChores } from '../assets/commonChores';
import ReusableChoreItem from './ReusableChoreItem';

interface SmartCameraProps {
  onTaskSuggestion?: (suggestion: string, photoUrl?: string) => void;
  onClose?: () => void;
}

function findMatchingChores(items: string[]) {
  const lowercaseItems = items.map(item => item.toLowerCase());
  return commonChores.filter(chore =>
    lowercaseItems.some(keyword =>
      chore.title.toLowerCase().includes(keyword) ||
      chore.category.toLowerCase().includes(keyword) ||
      (chore.keywords && chore.keywords.some(k => k.toLowerCase().includes(keyword)))
    )
  );
}

function findBestMatch(items: string[]): string | null {
  const lowercaseItems = items.map(item => item.toLowerCase());
  let bestChore: string | null = null;
  let bestScore = 0;
  for (const chore of commonChores) {
    let score = 0;
    for (const keyword of lowercaseItems) {
      if (chore.title.toLowerCase().includes(keyword)) score++;
      if (chore.category.toLowerCase().includes(keyword)) score++;
      if (chore.keywords && chore.keywords.some(k => k.toLowerCase().includes(keyword))) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestChore = chore.title;
    }
  }
  return bestScore > 0 ? bestChore : null;
}

function findIncompleteRecurringChores(items: string[], recurringChores: any[], userId: string | null): any[] {
  console.log('findIncompleteRecurringChores called with:', { items, recurringChoresCount: recurringChores?.length, userId });
  
  if (!userId || !recurringChores || recurringChores.length === 0) {
    console.log('Early return - missing data:', { userId: !!userId, recurringChores: !!recurringChores, length: recurringChores?.length });
    return [];
  }
  
  // Get user's incomplete recurring chores
  const userIncompleteChores = recurringChores.filter(chore => chore.assigned_to === userId && !chore.completed);
  console.log('User incomplete chores:', userIncompleteChores.map(chore => ({ title: chore.title, category: chore.category, completed: chore.completed })));
  
  // Use the existing keyword matching system from commonChores
  const lowercaseItems = items.map(item => item.toLowerCase());
  const matchingCommonChores = findMatchingChores(lowercaseItems);
  
  console.log('=== USING EXISTING KEYWORD MATCHING ===');
  console.log('Common chores that match AI items:', matchingCommonChores.map(chore => chore.title));
  
  // Now find recurring chores that match either:
  // 1. Exact title match with commonChores titles
  // 2. Category match with matching commonChores  
  // 3. Keyword match with AI-detected items
  
  const matches = userIncompleteChores.filter(chore => {
    const choreTitle = chore.title.toLowerCase();
    const choreCategory = chore.category.toLowerCase();
    
    // Check if this recurring chore title matches any common chore title
    const titleMatchesCommonChore = matchingCommonChores.some(commonChore => 
      choreTitle.includes(commonChore.title.toLowerCase()) || 
      commonChore.title.toLowerCase().includes(choreTitle)
    );
    
    // Check if this recurring chore category matches common chore categories
    const categoryMatchesCommonChore = matchingCommonChores.some(commonChore => 
      choreCategory === commonChore.category
    );
    
    // Check if this recurring chore matches AI-detected items using commonChores keywords
    const keywordMatches = matchingCommonChores.some(commonChore => {
      if (!commonChore.keywords) return false;
      
      // Check if any AI-detected items match commonChore keywords
      const commonChoreKeywordMatchesAI = commonChore.keywords.some(keyword => 
        lowercaseItems.some(aiItem => 
          keyword.toLowerCase().includes(aiItem) || 
          aiItem.includes(keyword.toLowerCase())
        )
      );
      
      // Check if recurring chore title contains commonChore keywords
      const choreContainsKeywords = commonChore.keywords.some(keyword => 
        choreTitle.includes(keyword.toLowerCase()) || 
        keyword.toLowerCase().includes(choreTitle)
      );
      
      return commonChoreKeywordMatchesAI && choreContainsKeywords;
    });
    
    const matches = titleMatchesCommonChore || categoryMatchesCommonChore || keywordMatches;
    
    if (matches) {
      console.log(`MATCH FOUND: "${chore.title}" (${chore.category})`);
      if (titleMatchesCommonChore) console.log('  - Reason: Title matches common chore');
      if (categoryMatchesCommonChore) console.log('  - Reason: Category matches common chore');
      if (keywordMatches) console.log('  - Reason: Keywords match AI detection');
    }
    
    return matches;
  });
  
  console.log('Final recurring chore matches:', matches.length);
  return matches;
}

const SmartCamera: React.FC<SmartCameraProps> = ({ onTaskSuggestion, onClose }) => {
  const theme = useTheme();
  const { recurringChores, userId, chorespaceId, toggleRecurringCompletion, fetchRecurringChores } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [type, setType] = useState<CameraType>('back');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [matchingChores, setMatchingChores] = useState<string[]>([]);
  const [otherItems, setOtherItems] = useState<string[]>([]);
  const [bestMatch, setBestMatch] = useState<string | null>(null);
  const [incompleteRecurringChores, setIncompleteRecurringChores] = useState<any[]>([]);
  const [capturedPhoto, setCapturedPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    if (!permission) return;
    if (!permission.granted) {
      requestPermission();
    }
    setHasPermission(permission.granted);
  }, [permission]);

  // Ensure recurring chores are loaded when camera opens
  useEffect(() => {
    if (chorespaceId && (!recurringChores || recurringChores.length === 0)) {
      console.log('SmartCamera: Fetching recurring chores for chorespace:', chorespaceId);
      fetchRecurringChores(chorespaceId);
    }
  }, [chorespaceId, recurringChores]);

  const extractItems = (result: string): string[] => {
    const match = result.match(/I see: (.*?)\. This might suggest/);
    if (match && match[1]) {
      return match[1].split(',').map(item => item.trim());
    }
    return [];
  };

  const handleCapture = async () => {
    if (cameraRef.current) {
      try {
        setIsAnalyzing(true);
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: true,
        });
        setCapturedPhoto(photo);
        const result = await analyzeImage(photo.base64);
        const items = extractItems(result);
        const match = findBestMatch(items);
        const foundChores = findMatchingChores(items).map(chore => chore.title);
        const foundOtherItems = items.filter(
          item =>
            !foundChores.some(choreTitle =>
              choreTitle.toLowerCase().includes(item.toLowerCase())
            ) &&
            !commonChores.some(chore =>
              chore.category.toLowerCase().includes(item.toLowerCase())
            )
        );
        const incompleteRecurring = findIncompleteRecurringChores(items, recurringChores, userId);
        
        // Debug logging
        console.log('SmartCamera Debug:');
        console.log('- AI detected items:', items);
        console.log('- User ID:', userId);
        console.log('- Total recurring chores:', recurringChores?.length || 0);
        console.log('- User recurring chores:', recurringChores?.filter(chore => chore.assigned_to === userId)?.length || 0);
        console.log('- Incomplete user recurring chores:', recurringChores?.filter(chore => chore.assigned_to === userId && !chore.completed)?.length || 0);
        console.log('- Found incomplete recurring chores:', incompleteRecurring.length);
        
        setBestMatch(match);
        setMatchingChores(foundChores);
        setOtherItems(foundOtherItems);
        setIncompleteRecurringChores(incompleteRecurring);
        setShowSuggestions(true);
      } catch (error) {
        Alert.alert('Error', 'Failed to analyze image. Please try again.', [{ text: 'OK' }]);
      } finally {
        setIsAnalyzing(false);
      }
    }
  };

  const handleSuggestionSelect = async (suggestion: string) => {
    if (onTaskSuggestion) {
      let photoUrl = undefined;
      if (capturedPhoto) {
        try {
          const fileExt = capturedPhoto.uri.split('.').pop();
          const fileName = `${Date.now()}.${fileExt}`;
          const filePath = `task-photos/${fileName}`;
          const base64 = await FileSystem.readAsStringAsync(capturedPhoto.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const binaryString = atob(base64);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const { data, error } = await supabase.storage
            .from('task-photos')
            .upload(filePath, bytes, {
              contentType: `image/${fileExt}`,
              upsert: true
            });
          if (!error) {
            const { data: { publicUrl } } = supabase.storage
              .from('task-photos')
              .getPublicUrl(filePath);
            photoUrl = publicUrl;
          }
        } catch (error) {
          Alert.alert('Error', 'Failed to upload photo. The task will be created without it.', [{ text: 'OK' }]);
        }
      }
      onTaskSuggestion(suggestion, photoUrl);
      setShowSuggestions(false);
      onClose?.();
    }
  };

  const handleCompleteRecurringChore = async (choreId: string, choreTitle: string) => {
    try {
      await toggleRecurringCompletion(choreId, true);
      
      // Remove the completed chore from the incomplete list
      setIncompleteRecurringChores(prev => prev.filter(chore => chore.id !== choreId));
      
      Alert.alert(
        'Great job!', 
        `You've completed "${choreTitle}"! Keep up the great work!`, 
        [{ text: 'OK', onPress: () => onClose?.() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to mark chore as completed. Please try again.', [{ text: 'OK' }]);
    }
  };

  const handleClose = () => {
    setShowSuggestions(false);
    onClose?.();
  };

  const toggleCameraType = () => {
    setType(type === 'back' ? 'front' : 'back');
  };

  if (hasPermission === null) {
    return <View />;
  }
  if (hasPermission === false) {
    return <Text>No access to camera</Text>;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background.default,
    },
    camera: {
      flex: 1,
      overflow: 'hidden',
    },
    header: {
      position: 'absolute',
      top: theme.spacing.lg,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: theme.spacing.lg,
      zIndex: 2,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: theme.borderRadius.round,
      backgroundColor: theme.colors.background.paper,
      justifyContent: 'center',
      alignItems: 'center',
      ...theme.shadows.md,
    },
    captureContainer: {
      position: 'absolute',
      bottom: theme.spacing.xl,
      left: 0,
      right: 0,
      alignItems: 'center',
      zIndex: 2,
    },
    captureButton: {
      width: 70,
      height: 70,
      borderRadius: theme.borderRadius.round,
      backgroundColor: theme.colors.primary.main,
      justifyContent: 'center',
      alignItems: 'center',
    },
    captureButtonInner: {
      width: 60,
      height: 60,
      borderRadius: theme.borderRadius.round,
      backgroundColor: theme.colors.primary.light,
      justifyContent: 'center',
      alignItems: 'center',
    },
    suggestionsContainer: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.45)',
      justifyContent: 'flex-end',
    },
    suggestionsContent: {
      backgroundColor: theme.colors.background.default,
      borderTopLeftRadius: theme.borderRadius.xl,
      borderTopRightRadius: theme.borderRadius.xl,
      padding: theme.spacing.lg,
      maxHeight: '80%',
      ...theme.shadows.lg,
    },
    suggestionsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: theme.spacing.md,
    },
    suggestionsTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    suggestionsTitle: {
      fontWeight: 'bold',
      color: theme.colors.text.primary,
      marginLeft: theme.spacing.sm,
      fontSize: theme.typography.fontSize.lg,
      fontFamily: theme.typography.fontFamily.bold,
    },
    closeSuggestionsButton: {
      padding: theme.spacing.sm,
    },
    suggestionsList: {
      maxHeight: '80%',
    },
    bestMatchContainer: {
      marginBottom: theme.spacing.xl,
    },
    bestMatchLabel: {
      color: theme.colors.text.secondary,
      marginBottom: theme.spacing.sm,
      fontWeight: 'bold',
      fontFamily: theme.typography.fontFamily.medium,
    },
    bestMatchButton: {
      backgroundColor: theme.colors.primary.light,
      padding: theme.spacing.lg,
      borderRadius: theme.borderRadius.xl,
    },
    bestMatchContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    bestMatchText: {
      color: theme.colors.primary.main,
      marginLeft: theme.spacing.md,
      fontWeight: 'bold',
      fontSize: theme.typography.fontSize.xl,
      fontFamily: theme.typography.fontFamily.bold,
    },
    matchingChoreItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      backgroundColor: theme.colors.background.default,
      borderRadius: theme.borderRadius.lg,
      marginBottom: theme.spacing.sm,
      ...theme.shadows.sm,
    },
    matchingChoreContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    matchingChoreText: {
      color: theme.colors.text.primary,
      marginLeft: theme.spacing.sm,
      fontSize: theme.typography.fontSize.md,
      fontFamily: theme.typography.fontFamily.medium,
    },
    divider: {
      height: 1,
      backgroundColor: theme.colors.grey[200],
      marginVertical: theme.spacing.lg,
    },
    otherItemsLabel: {
      color: theme.colors.text.secondary,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
      fontWeight: 'bold',
      fontFamily: theme.typography.fontFamily.medium,
    },
    otherSuggestionsLabel: {
      color: theme.colors.text.secondary,
      marginBottom: theme.spacing.sm,
      fontWeight: 'bold',
      fontFamily: theme.typography.fontFamily.medium,
    },
    suggestionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.grey[200],
    },
    suggestionText: {
      color: theme.colors.text.primary,
      fontSize: theme.typography.fontSize.md,
      fontFamily: theme.typography.fontFamily.regular,
    },
    noMatchesContainer: {
      alignItems: 'center',
      padding: theme.spacing.xl,
      marginTop: theme.spacing.lg,
    },
    noMatchesText: {
      color: theme.colors.text.primary,
      marginTop: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      fontWeight: 'bold',
      fontSize: theme.typography.fontSize.xl,
      fontFamily: theme.typography.fontFamily.bold,
    },
    noMatchesSubtext: {
      color: theme.colors.text.secondary,
      textAlign: 'center',
      fontSize: theme.typography.fontSize.sm,
      fontFamily: theme.typography.fontFamily.regular,
    },
    quickCompleteLabel: {
      color: theme.colors.text.primary,
      marginBottom: theme.spacing.xs,
      marginTop: theme.spacing.sm,
      fontWeight: 'bold',
      fontSize: theme.typography.fontSize.md,
      fontFamily: theme.typography.fontFamily.bold,
    },
    quickCompleteSubtext: {
      color: theme.colors.text.secondary,
      marginBottom: theme.spacing.sm,
      fontSize: theme.typography.fontSize.xs,
      fontFamily: theme.typography.fontFamily.regular,
    },
  });

  return (
    <Modal
      visible={true}
      animationType="slide"
      onRequestClose={handleClose}
      presentationStyle="fullScreen"
    >
      <View style={styles.container}>
        <CameraView
          style={styles.camera}
          facing={type}
          ref={cameraRef}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
            >
              <Ionicons name="close" size={24} color={theme.colors.primary.main} />
            </TouchableOpacity>
          </View>

          <View style={styles.captureContainer}>
            <TouchableOpacity
              style={styles.captureButton}
              onPress={handleCapture}
              disabled={isAnalyzing}
            >
              <View style={styles.captureButtonInner}>
                <Ionicons name={isAnalyzing ? 'hourglass' : 'camera'} size={24} color={theme.colors.primary.main} />
              </View>
            </TouchableOpacity>
          </View>
        </CameraView>

        <Modal
          visible={showSuggestions}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowSuggestions(false)}
        >
          <View style={styles.suggestionsContainer}>
            <Surface style={styles.suggestionsContent}>
              <View style={styles.suggestionsHeader}>
                <View style={styles.suggestionsTitleContainer}>
                  <Ionicons name="bulb" size={20} color="#666" />
                  <Text style={styles.suggestionsTitle}>AI search results</Text>
                </View>
                <TouchableOpacity
                  style={styles.closeSuggestionsButton}
                  onPress={() => setShowSuggestions(false)}
                >
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.suggestionsList}>
                {incompleteRecurringChores.length > 0 && (
                  <>
                    <Text style={styles.quickCompleteLabel}>Quick Complete</Text>
                    <Text style={styles.quickCompleteSubtext}>Complete these matching chores instantly!</Text>
                    {incompleteRecurringChores.map((chore, index) => (
                      <ReusableChoreItem
                        key={`recurring-${index}`}
                        title={chore.title}
                        category={chore.category}
                        effort={chore.effort}
                        onPress={() => handleCompleteRecurringChore(chore.id, chore.title)}
                        variant="quick-complete"
                      />
                    ))}
                    <View style={styles.divider} />
                  </>
                )}

                {bestMatch && (
                  <View style={styles.bestMatchContainer}>
                    <Text style={styles.bestMatchLabel}>Best Match</Text>
                    <TouchableOpacity
                      style={styles.bestMatchButton}
                      onPress={() => handleSuggestionSelect(bestMatch)}
                    >
                      <View style={styles.bestMatchContent}>
                        <Ionicons name="star" size={28} color={theme.colors.primary.main} />
                        <Text style={styles.bestMatchText}>{bestMatch}</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {!bestMatch && matchingChores.length === 0 ? (
                  <View style={styles.noMatchesContainer}>
                    <Ionicons name="search" size={48} color="#666" />
                    <Text style={styles.noMatchesText}>No close matches found</Text>
                    <Text style={styles.noMatchesSubtext}>Try taking another photo or manually create a task</Text>
                  </View>
                ) : (
                  <>
                    {matchingChores.filter(chore => chore !== bestMatch).length > 0 && (
                      <>
                        <Text style={styles.otherSuggestionsLabel}>Other Matching Chores</Text>
                        {matchingChores
                          .filter(chore => chore !== bestMatch)
                          .map((suggestion, index) => (
                            <TouchableOpacity
                              key={index}
                              style={styles.matchingChoreItem}
                              onPress={() => handleSuggestionSelect(suggestion)}
                            >
                              <View style={styles.matchingChoreContent}>
                                <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary.main} />
                                <Text style={styles.matchingChoreText}>{suggestion}</Text>
                              </View>
                              <Ionicons name="chevron-forward" size={24} color="#666" />
                            </TouchableOpacity>
                          ))}
                      </>
                    )}
                  </>
                )}

                {otherItems.length > 0 && (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.otherItemsLabel}>Other Items Found</Text>
                    {otherItems.map((suggestion, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.suggestionItem}
                        onPress={() => handleSuggestionSelect(suggestion)}
                      >
                        <Text style={styles.suggestionText}>{suggestion}</Text>
                        <Ionicons name="chevron-forward" size={24} color="#666" />
                      </TouchableOpacity>
                    ))}
                  </>
                )}
              </ScrollView>
            </Surface>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

export default SmartCamera; 