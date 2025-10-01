// @ts-nocheck
import './src/config/web-polyfills';
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppProvider } from './src/context/AppContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { useApp } from './src/context/AppContext';
import Ionicons from '@expo/vector-icons/Ionicons';
import { View, ActivityIndicator } from 'react-native';
import {
  useFonts,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './src/config/supabase';
import { Provider as PaperProvider } from 'react-native-paper';
import CustomTabBar from './src/components/CustomTabBar';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';

// Import screens
const LoginScreen = React.lazy(() => import('./src/screens/LoginScreen'));
const RegisterScreen = React.lazy(() => import('./src/screens/RegisterScreen'));
const ChorespaceScreen = React.lazy(() => import('./src/screens/ChorespaceScreen'));
const ChoresScreen = React.lazy(() => import('./src/screens/main/ChoresScreen'));
const HomeScreen = React.lazy(() => import('./src/screens/main/HomeScreen'));
const HistoryScreen = React.lazy(() => import('./src/screens/main/HistoryScreen'));
const RoutineScreen = React.lazy(() => import('./src/screens/main/RoutineScreen'));
const ProfileScreen = React.lazy(() => import('./src/screens/main/ProfileScreen'));
const NotificationsScreen = React.lazy(() => import('./src/screens/main/NotificationsScreen'));

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  const theme = useTheme();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }: any) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary.main,
        tabBarInactiveTintColor: theme.colors.text.primary,
        tabBarStyle: {
          backgroundColor: theme.colors.background.paper,
          borderTopColor: theme.colors.grey[800],
        },
        tabBarLabelStyle: {
          color: theme.colors.text.primary,
          fontFamily: 'Outfit-Regular',
        },
      })}
      tabBar={(props: any) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Chores" component={ChoresScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Routine" component={RoutineScreen} />
    </Tab.Navigator>
  );
};

const MainTabs = () => {
  const theme = useTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: theme.colors.background.default,
        },
      }}
    >
      <Stack.Screen name="MainTabs" component={TabNavigator} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
};

const Navigation = () => {
  const { session, loading, chorespaceId } = useApp();
  const theme = useTheme();

  console.log('Navigation Debug:', { 
    hasSession: !!session, 
    loading, 
    hasChorespaceId: !!chorespaceId,
    userId: session?.user?.id 
  });

  if (loading) {
    console.log('Navigation showing loading spinner');
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background.default }}>
        <ActivityIndicator size="large" color={theme.colors.primary.main} />
      </View>
    );
  }

  console.log('Navigation rendering routes based on state:', {
    isLoggedIn: !!session,
    hasChorespace: !!chorespaceId
  });

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: theme.colors.background.default,
        },
      }}
    >
      {!session ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : !chorespaceId ? (
        <Stack.Screen 
          name="Chorespace" 
          component={ChorespaceScreen}
        />
      ) : (
        <Stack.Screen 
          name="MainApp" 
          component={MainTabs} 
        />
      )}
    </Stack.Navigator>
  );
};

const ThemedApp = () => {
  const theme = useTheme();
  
  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: theme.colors.primary.main,
          background: theme.colors.background.default,
          card: theme.colors.background.paper,
          text: theme.colors.text.primary,
          border: theme.colors.grey[800],
          notification: theme.colors.primary.main,
        },
      }}
    >
      <Navigation />
    </NavigationContainer>
  );
};

const LoadingScreen = () => {
  const theme = useTheme();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background.default }}>
      <ActivityIndicator size="large" color={theme.colors.primary.main} />
    </View>
  );
};

const App = () => {
  let [fontsLoaded] = useFonts({
    'Outfit-Regular': Outfit_400Regular,
    'Outfit-Medium': Outfit_500Medium,
    'Outfit-SemiBold': Outfit_600SemiBold,
    'Outfit-Bold': Outfit_700Bold,
  });

  // Add global function to clear sessions
  if (typeof window !== 'undefined') {
    (window as any).clearSessions = async () => {
      try {
        await supabase.auth.signOut();
        await AsyncStorage.removeItem('supabase.auth.token');
        await AsyncStorage.removeItem('supabase.auth.refreshToken');
        console.log('Sessions cleared successfully');
        window.location.reload();
      } catch (error) {
        console.error('Error clearing sessions:', error);
      }
    };
  }

  useEffect(() => {
    SystemUI.setBackgroundColorAsync('#000'); // Set navigation bar to dark
  }, []);

  if (!fontsLoaded) {
    return (
      <ThemeProvider>
        <LoadingScreen />
      </ThemeProvider>
    );
  }

  return (
    <>
      <StatusBar style="light" backgroundColor="rgb(255 216 166)" />
      <PaperProvider>
        <ThemeProvider>
          <AppProvider>
            <React.Suspense fallback={<LoadingScreen /> }>
              <ThemedApp />
            </React.Suspense>
          </AppProvider>
        </ThemeProvider>
      </PaperProvider>
    </>
  );
};

export default App; 