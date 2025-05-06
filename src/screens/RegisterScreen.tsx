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

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { signUp } = useApp();
  const theme = useTheme();

  const handleRegister = async () => {
    if (!firstName.trim()) {
      Alert.alert('Error', 'Please enter your first name');
      return;
    }

    if (!lastName.trim()) {
      Alert.alert('Error', 'Please enter your last name');
      return;
    }

    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    try {
      await signUp(email, password, firstName, lastName);
      Alert.alert(
        'Success',
        'Registration successful! Please check your email to verify your account.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Registration failed');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background.default }]}>
      <Text style={[styles.title, { color: theme.colors.text.primary }]}>Create Account</Text>
      
      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper,
          fontFamily: 'Outfit-Regular',
        }]}
        placeholder="First Name"
        placeholderTextColor={theme.colors.text.secondary}
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
      />
      
      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper,
          fontFamily: 'Outfit-Regular',
        }]}
        placeholder="Last Name"
        placeholderTextColor={theme.colors.text.secondary}
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
      />

      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper,
          fontFamily: 'Outfit-Regular',
        }]}
        placeholder="Email"
        placeholderTextColor={theme.colors.text.secondary}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper,
          fontFamily: 'Outfit-Regular',
        }]}
        placeholder="Password"
        placeholderTextColor={theme.colors.text.secondary}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper,
          fontFamily: 'Outfit-Regular',
        }]}
        placeholder="Confirm Password"
        placeholderTextColor={theme.colors.text.secondary}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
      />

      <TouchableOpacity 
        style={[styles.button, { backgroundColor: theme.colors.primary.main }]}
        onPress={handleRegister}
      >
        <Text style={[styles.buttonText, { 
          color: theme.colors.primary.contrast,
          fontFamily: 'Outfit-Bold',
        }]}>Register</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={[styles.login, { 
          color: theme.colors.secondary.main,
          fontFamily: 'Outfit-Regular',
        }]}>
          Already have an account? Login
        </Text>
      </TouchableOpacity>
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
    fontFamily: 'Outfit-Bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    fontSize: 16,
  },
  button: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    fontSize: 16,
  },
  login: {
    textAlign: 'center',
    marginTop: 20,
  },
});

export default RegisterScreen; 