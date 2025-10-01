// @ts-nocheck
import React, { useState, useRef, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Text, TouchableWithoutFeedback, Dimensions, StyleSheet as RNStyleSheet, Animated, Easing } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { NavigationHelpers, ParamListBase, TabNavigationState } from '@react-navigation/native';
const SmartCamera = React.lazy(() => import('./SmartCamera'));
const AddChoreModal = React.lazy(() => import('./AddChoreModal'));

const TAB_BAR_HEIGHT = 60;
const FAB_SIZE = 64;

const CustomTabBar = ({ state, descriptors, navigation }: any) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showSmartCamera, setShowSmartCamera] = useState(false);
  const [isAddChoreModalVisible, setIsAddChoreModalVisible] = useState(false);
  const [addChoreInitialTitle, setAddChoreInitialTitle] = useState<string | undefined>(undefined);
  const [addChoreInitialStep, setAddChoreInitialStep] = useState<number | undefined>(undefined);
  const windowWidth = Dimensions.get('window').width;
  const windowHeight = Dimensions.get('window').height;

  // Animation values
  const fabAnim = useRef(new Animated.Value(0)).current; // 0: closed, 1: open
  const menuAnim = useRef(new Animated.Value(0)).current; // 0: closed, 1: open

  useEffect(() => {
    Animated.timing(fabAnim, {
      toValue: isMenuOpen ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
    Animated.timing(menuAnim, {
      toValue: isMenuOpen ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();
  }, [isMenuOpen]);

  const handleFabPress = () => {
    setIsMenuOpen((open: boolean) => !open);
  };

  const handleAddTask = () => {
    setIsMenuOpen(false);
    navigation.emit({ type: 'addTask' } as any);
  };

  const handleAICamera = () => {
    setIsMenuOpen(false);
    setShowSmartCamera(true);
  };

  const handleTaskSuggestion = (choreTitle: string) => {
    setShowSmartCamera(false);
    setAddChoreInitialTitle(choreTitle);
    setAddChoreInitialStep(2);
    setIsAddChoreModalVisible(true);
  };

  return (
    <>
      <React.Suspense fallback={null}>
        {showSmartCamera && (
          // @ts-ignore - lazy any
          <SmartCamera onTaskSuggestion={handleTaskSuggestion as any} />
        )}
        {/* @ts-ignore - lazy any */}
        <AddChoreModal
          isVisible={isAddChoreModalVisible as any}
          onClose={() => setIsAddChoreModalVisible(false) as any}
          chorespaceId={/* TODO: pass correct chorespaceId here */ '' as any}
          createdBy={/* TODO: pass correct userId here */ '' as any}
          initialChoreTitle={addChoreInitialTitle as any}
          initialStep={addChoreInitialStep as any}
        />
      </React.Suspense>
      {/* Overlay and Menu rendered at the root level */}
      {isMenuOpen && (
        <>
          <TouchableWithoutFeedback onPress={() => setIsMenuOpen(false)}>
            <View style={[styles.overlay, RNStyleSheet.absoluteFillObject]} />
          </TouchableWithoutFeedback>
          <Animated.View
            style={[
              styles.menuContainer,
              {
                bottom: TAB_BAR_HEIGHT + FAB_SIZE - 16,
                right: 24,
                opacity: menuAnim,
                transform: [
                  {
                    translateY: menuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [40, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* AI Camera */}
            <View style={styles.menuRow}>
              <View style={styles.menuPill}>
                <Text style={styles.menuText}>Chore Camera</Text>
              </View>
              <TouchableOpacity style={styles.menuIconButton} onPress={handleAICamera}>
                <Ionicons name="camera" size={26} color="#fff" />
              </TouchableOpacity>
            </View>
            {/* Add Task */}
            <View style={styles.menuRow}>
              <View style={styles.menuPill}>
                <Text style={styles.menuText}>Log Chore</Text>
              </View>
              <TouchableOpacity style={styles.menuIconButton} onPress={handleAddTask}>
                <Ionicons name="add" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </>
      )}
      <View style={styles.tabBarContainer}>
        {/* Tab icons (all except the last one, which is reserved for FAB) */}
        {state.routes.map((route: any, index: number) => {
          // We'll skip rendering the last tab as an icon, and use it for the FAB
          if (index === state.routes.length) return null;
          const { options } = descriptors[route.key];
          let label: string = '';
          if (typeof options.tabBarLabel === 'string') label = options.tabBarLabel;
          else if (typeof options.tabBarLabel === 'function') label = '';
          else if (typeof options.title === 'string') label = options.title;
          else if (typeof route.name === 'string') label = route.name;
          const isFocused = state.index === index;
          let iconName: keyof typeof Ionicons.glyphMap;
          if (route.name === 'Home') iconName = isFocused ? 'home' : 'home-outline';
          else if (route.name === 'Chores') iconName = isFocused ? 'list' : 'list-outline';
          else if (route.name === 'History') iconName = isFocused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'Routine') iconName = isFocused ? 'repeat' : 'repeat-outline';
          else if (route.name === 'Profile') iconName = isFocused ? 'person' : 'person-outline';
          else iconName = 'ellipse';
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarTestID}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              style={styles.tabButton}
            >
              <Ionicons name={iconName} size={28} color={isFocused ? colors.primary.contrast : colors.primary.main} />
              <Text style={[styles.tabLabel, { color: isFocused ? colors.primary.contrast : colors.primary.main }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
        {/* Notch and FAB on the right */}
        <View style={styles.fabNotchContainer} pointerEvents="box-none">
          {/* <View style={styles.fabNotch} /> */}
          <Animated.View
            style={[
              styles.fabButton,
              {
                transform: [
                  {
                    rotate: fabAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '45deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
              onPress={handleFabPress}
              activeOpacity={0.85}
            >
              <Ionicons name='add' size={36} color="#fff" />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    height: TAB_BAR_HEIGHT,
    backgroundColor: colors.secondary.dark,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
    paddingHorizontal: 12,
    paddingRight: 80,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: TAB_BAR_HEIGHT,
  },
  fabNotchContainer: {
    position: 'absolute',
    right: 18,
    bottom: 0,
    top: -20,
    width: FAB_SIZE,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  fabNotch: {
    position: 'absolute',
    bottom: 0,
    width: FAB_SIZE + 16,
    height: FAB_SIZE / 2 + 8,
    backgroundColor: colors.background.paper,
    borderTopLeftRadius: FAB_SIZE,
    borderTopRightRadius: FAB_SIZE,
    zIndex: 1,
  },
  fabButton: {
    position: 'absolute',
    bottom: 8,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.secondary.dark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 2,
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 10,
  },
  menuContainer: {
    position: 'absolute',
    alignItems: 'flex-end',
    zIndex: 20,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  menuPill: {
    backgroundColor: colors.secondary.dark,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    alignSelf: 'center',
  },
  menuText: {
    color: '#fff',
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  menuIconButton: {
    backgroundColor: colors.secondary.dark,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
    marginTop: 2,
    textAlign: 'center',
    opacity: 0.85,
  },
});

export default CustomTabBar; 