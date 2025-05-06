import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chorespace: undefined;
  Chores: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Chorespace'>;

const ChorespaceScreen: React.FC<Props> = ({ navigation }) => {
  const [inviteCode, setInviteCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { createChorespace, joinChorespace, chorespaceId } = useApp();
  const theme = useTheme();

  const handleCreateChorespace = async () => {
    try {
      setIsLoading(true);
      await createChorespace();
      navigation.navigate('Chores');
    } catch (error) {
      console.error('Error creating chorespace:', error);
      Alert.alert('Error', 'Failed to create chorespace. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinChorespace = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Error', 'Please enter an invite code');
      return;
    }

    try {
      setIsLoading(true);
      console.log('Joining with invite code:', inviteCode.trim());
      await joinChorespace(inviteCode.trim());
      navigation.navigate('Chores');
    } catch (error: any) {
      console.error('Error joining chorespace:', error);
      Alert.alert(
        'Error Joining Chorespace',
        `Failed to join with code: ${inviteCode.trim()}\n\n${error.message || 'Please check the invite code and try again.'}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (chorespaceId) {
    navigation.navigate('Chores');
    return null;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background.default }]}>
      <Text style={[styles.title, { color: theme.colors.text.primary }]}>Welcome to ChoreApp!</Text>
      <Text style={[styles.subtitle, { color: theme.colors.text.secondary }]}>
        Create or join a chorespace to get started
      </Text>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text.primary }]}>
          Create New Chorespace
        </Text>
        <TouchableOpacity 
          style={[
            styles.button, 
            { backgroundColor: theme.colors.primary.main },
            isLoading && styles.buttonDisabled
          ]}
          onPress={handleCreateChorespace}
          disabled={isLoading}
        >
          <Text style={[styles.buttonText, { color: theme.colors.primary.contrast }]}>
            {isLoading ? 'Creating...' : 'Create Chorespace'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text.primary }]}>
          Join Existing Chorespace
        </Text>
        <TextInput
          style={[styles.input, { 
            borderColor: theme.colors.grey[300],
            color: theme.colors.text.primary,
            backgroundColor: theme.colors.background.paper
          }]}
          placeholder="Enter Invite Code"
          placeholderTextColor={theme.colors.text.secondary}
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isLoading}
        />
        <TouchableOpacity 
          style={[
            styles.button, 
            { backgroundColor: theme.colors.secondary.main },
            isLoading && styles.buttonDisabled
          ]}
          onPress={handleJoinChorespace}
          disabled={isLoading}
        >
          <Text style={[styles.buttonText, { color: theme.colors.secondary.contrast }]}>
            {isLoading ? 'Joining...' : 'Join Chorespace'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
  },
  button: {
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ChorespaceScreen; 