import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, Modal, ScrollView, Animated } from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import { analyzeImage } from '../services/ai';
import { Ionicons } from '@expo/vector-icons';
import { Surface, Button, useTheme } from 'react-native-paper';
import { supabase } from '../config/supabase';
import * as FileSystem from 'expo-file-system';
//import { useTheme } from '../../context/ThemeContext';

interface SmartCameraProps {
  onTaskSuggestion?: (suggestion: string, photoUrl?: string) => void;
}

const COMMON_CHORES = [
  'Wash dishes',
  'Clean bathroom',
  'Vacuum floors',
  'Do laundry',
  'Take out trash',
  'Make bed',
  'Clean kitchen',
  'Dust furniture',
  'Mop floors',
  'Clean windows',
  'Water plants',
];

const choreKeywords: { [key: string]: string[] } = {
  'wash dishes': ['dish', 'dishes', 'sink', 'plate', 'plates', 'kitchen', 'dirty dishes'],
  'clean bathroom': ['bathroom', 'toilet', 'shower', 'bathtub', 'bath'],
  'vacuum/mop floors': ['vacuum', 'carpet', 'floor', 'rug', 'dust'],
  'do laundry': ['laundry', 'clothes', 'washing machine', 'dryer', 'fabric'],
  'take out trash': ['trash', 'garbage', 'waste', 'bin', 'trashcan', 'plastic bag'],
  'make bed': ['bed', 'mattress', 'pillow', 'sheets', 'blanket'],
  'clean kitchen': ['kitchen', 'counter', 'stove', 'oven', 'microwave'],
  'dust furniture': ['dust', 'furniture', 'table', 'shelf', 'cabinet'],
  'cooking': ['cooking', 'cook', 'microwave', 'oven', 'stove', 'pantry'],
  'clean windows': ['window', 'glass', 'mirror', 'pane'],
  'water plants': ['plant', 'plants', 'flower', 'flowers', 'watering', 'garden', 'pot', 'pots'],
};

function findBestMatch(items: string[]): string | null {
  const lowercaseItems = items.map(item => item.toLowerCase());
  const lowercaseChores = COMMON_CHORES.map(chore => chore.toLowerCase());
  const scores = lowercaseChores.map((chore) => {
    let score = 0;
    const keywords = choreKeywords[chore] || [];
    lowercaseItems.forEach(item => {
      if (keywords.some(keyword => item.includes(keyword))) {
        score += 1;
      }
    });
    return { chore: COMMON_CHORES[lowercaseChores.indexOf(chore)], score };
  });
  const bestMatch = scores.sort((a, b) => b.score - a.score)[0];
  return bestMatch.score > 0 ? bestMatch.chore : null;
}

const SmartCamera: React.FC<SmartCameraProps> = ({ onTaskSuggestion }) => {
  const theme = useTheme();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [type, setType] = useState<'back' | 'front'>('back');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [bestMatch, setBestMatch] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(true);
  const [capturedPhoto, setCapturedPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
    return () => {
      if (cameraRef.current) {
        cameraRef.current = null;
      }
    };
  }, []);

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
        setBestMatch(match);
        const matchingChores = COMMON_CHORES.filter(chore => {
          const keywords = choreKeywords[chore.toLowerCase()] || [];
          return items.some(item =>
            keywords.some(keyword => item.toLowerCase().includes(keyword))
          );
        });
        setSuggestions([...matchingChores, ...items]);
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
      setShowCamera(false);
    }
  };

  const handleClose = () => {
    setShowSuggestions(false);
    setShowCamera(false);
    if (cameraRef.current) {
      cameraRef.current = null;
    }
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
      backgroundColor: theme.colors.background,
    },
    camera: {
      flex: 1,
    },
    header: {
      position: 'absolute',
      top: 50,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 20,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 24,
      backgroundColor: theme.colors.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
    },
    captureContainer: {
      position: 'absolute',
      bottom: 40,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    captureButton: {
      width: 70,
      height: 70,
      borderRadius: 40,
      backgroundColor: theme.colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.colors.shadow,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 5,
    },
    captureButtonInner: {
      width: 60,
      height: 60,
      borderRadius: 35,
      backgroundColor: theme.colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    suggestionsContainer: {
      flex: 1,
      backgroundColor: theme.colors.scrim,
      justifyContent: 'flex-end',
    },
    suggestionsContent: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      padding: 20,
      maxHeight: '80%',
    },
    suggestionsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    suggestionsTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    suggestionsTitle: {
      fontWeight: 'bold',
      color: theme.colors.onBackground,
      marginLeft: 8,
      fontSize: 18,
    },
    closeSuggestionsButton: {
      padding: 8,
    },
    suggestionsList: {
      maxHeight: '80%',
    },
    bestMatchContainer: {
      marginBottom: 24,
    },
    bestMatchLabel: {
      color: theme.colors.onSurfaceVariant,
      marginBottom: 8,
      fontWeight: 'bold',
    },
    bestMatchButton: {
      backgroundColor: theme.colors.primaryContainer,
      padding: 16,
      borderRadius: 24,
    },
    bestMatchContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    bestMatchText: {
      color: theme.colors.primary,
      marginLeft: 12,
      fontWeight: 'bold',
      fontSize: 20,
    },
    matchingChoreItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.surfaceVariant,
      borderRadius: 20,
      marginBottom: 8,
    },
    matchingChoreContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    matchingChoreText: {
      color: theme.colors.onBackground,
      marginLeft: 8,
      fontSize: 16,
    },
    divider: {
      height: 1,
      backgroundColor: theme.colors.outline,
      marginVertical: 16,
    },
    otherItemsLabel: {
      color: theme.colors.onSurfaceVariant,
      marginBottom: 8,
      marginTop: 8,
      fontWeight: 'bold',
    },
    otherSuggestionsLabel: {
      color: theme.colors.onSurfaceVariant,
      marginBottom: 8,
      fontWeight: 'bold',
    },
    suggestionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outline,
    },
    suggestionText: {
      color: theme.colors.onBackground,
      fontSize: 16,
    },
    noMatchesContainer: {
      alignItems: 'center',
      padding: 24,
      marginTop: 20,
    },
    noMatchesText: {
      color: theme.colors.onBackground,
      marginTop: 16,
      marginBottom: 8,
      fontWeight: 'bold',
      fontSize: 18,
    },
    noMatchesSubtext: {
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      fontSize: 14,
    },
  });

  return (
    <Modal
      visible={showCamera}
      animationType="slide"
      onRequestClose={handleClose}
      presentationStyle="fullScreen"
    >
      <View style={styles.container}>
        <Camera
          style={styles.camera}
          type={type === 'back' ? CameraType.back : CameraType.front}
          ref={cameraRef}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
            >
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View style={styles.captureContainer}>
            <TouchableOpacity
              style={styles.captureButton}
              onPress={handleCapture}
              disabled={isAnalyzing}
            >
              <View style={styles.captureButtonInner}>
                <Ionicons name={isAnalyzing ? 'hourglass' : 'camera'} size={24} color="white" />
              </View>
            </TouchableOpacity>
          </View>
        </Camera>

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
                {bestMatch && (
                  <View style={styles.bestMatchContainer}>
                    <Text style={styles.bestMatchLabel}>Best Match</Text>
                    <TouchableOpacity
                      style={styles.bestMatchButton}
                      onPress={() => handleSuggestionSelect(bestMatch)}
                    >
                      <View style={styles.bestMatchContent}>
                        <Ionicons name="star" size={28} color={theme.colors.primary} />
                        <Text style={styles.bestMatchText}>{bestMatch}</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {!bestMatch && suggestions.filter(suggestion => COMMON_CHORES.includes(suggestion)).length === 0 ? (
                  <View style={styles.noMatchesContainer}>
                    <Ionicons name="search" size={48} color="#666" />
                    <Text style={styles.noMatchesText}>No close matches found</Text>
                    <Text style={styles.noMatchesSubtext}>Try taking another photo or manually create a task</Text>
                  </View>
                ) : (
                  <>
                    {suggestions
                      .filter(suggestion => COMMON_CHORES.includes(suggestion))
                      .filter(suggestion => suggestion !== bestMatch)
                      .length > 0 && (
                      <>
                        <Text style={styles.otherSuggestionsLabel}>Other Matching Chores</Text>
                        {suggestions
                          .filter(suggestion => COMMON_CHORES.includes(suggestion))
                          .filter(suggestion => suggestion !== bestMatch)
                          .map((suggestion, index) => (
                            <TouchableOpacity
                              key={index}
                              style={styles.matchingChoreItem}
                              onPress={() => handleSuggestionSelect(suggestion)}
                            >
                              <View style={styles.matchingChoreContent}>
                                <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                                <Text style={styles.matchingChoreText}>{suggestion}</Text>
                              </View>
                              <Ionicons name="chevron-forward" size={24} color="#666" />
                            </TouchableOpacity>
                          ))}
                      </>
                    )}
                  </>
                )}

                {suggestions.filter(suggestion => !COMMON_CHORES.includes(suggestion)).length > 0 && (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.otherItemsLabel}>Other Items Found</Text>
                    {suggestions
                      .filter(suggestion => !COMMON_CHORES.includes(suggestion))
                      .map((suggestion, index) => (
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