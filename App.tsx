import './src/config/web-polyfills';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppProvider } from './src/context/AppContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { useApp } from './src/context/AppContext';
import { Ionicons } from '@expo/vector-icons';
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

// Import screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ChorespaceScreen from './src/screens/ChorespaceScreen';
import ChoresScreen from './src/screens/main/ChoresScreen';
import HomeScreen from './src/screens/main/HomeScreen';
import HistoryScreen from './src/screens/main/HistoryScreen';
import ProfileScreen from './src/screens/main/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const theme = useTheme();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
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
      tabBar={props => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Chores" component={ChoresScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const Navigation = () => {
  const { session, loading, chorespaceId } = useApp();
  const theme = useTheme();

  console.log('Navigation Debug:', { session, loading, chorespaceId });

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background.default }}>
        <ActivityIndicator size="large" color={theme.colors.primary.main} />
      </View>
    );
  }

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

const LoadingScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#2e294eff' }}>
    <ActivityIndicator size="large" color="#8661c1ff" />
  </View>
);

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

  if (!fontsLoaded) {
    return <LoadingScreen />;
  }

  return (
    <PaperProvider>
      <ThemeProvider>
        <AppProvider>
          <ThemedApp />
        </AppProvider>
      </ThemeProvider>
    </PaperProvider>
  );
};

export default App; 