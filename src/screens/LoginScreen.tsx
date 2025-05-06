import React, { useState } from 'react';
import { View, TextInput, Button, StyleSheet, Text, TouchableOpacity, SafeAreaView } from 'react-native';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chorespace: undefined;
  Chores: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { logIn, forgotPassword } = useApp();
  const theme = useTheme();

  const handleLogin = async () => {
    try {
      await logIn(email, password);
    } catch (error) {
      console.error('Login error:', error);
      // Handle error (show alert, etc.)
    }
  };

  const handleForgotPassword = async () => {
    try {
      await forgotPassword(email);
      // Show success message
    } catch (error) {
      console.error('Forgot password error:', error);
      // Handle error
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background.default }]}>
      <Text style={[styles.title, { color: theme.colors.text.primary }]}>Welcome Back!</Text>
      <TextInput
        style={[styles.input, { 
          borderColor: theme.colors.grey[300],
          color: theme.colors.text.primary,
          backgroundColor: theme.colors.background.paper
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
          backgroundColor: theme.colors.background.paper
        }]}
        placeholder="Password"
        placeholderTextColor={theme.colors.text.secondary}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TouchableOpacity 
        style={[styles.button, { backgroundColor: theme.colors.primary.main }]}
        onPress={handleLogin}
      >
        <Text style={[styles.buttonText, { color: theme.colors.primary.contrast }]}>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={handleForgotPassword}>
        <Text style={[styles.forgotPassword, { color: theme.colors.secondary.main }]}>
          Forgot Password?
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={[styles.register, { color: theme.colors.secondary.main }]}>
          Don't have an account? Register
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
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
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
    marginTop: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  forgotPassword: {
    textAlign: 'center',
    marginTop: 10,
  },
  register: {
    textAlign: 'center',
    marginTop: 20,
  },
});

export default LoginScreen; 