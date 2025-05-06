import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';

interface UserProfile {
  id: string;
  first_name: string;
  email: string;
  chores_done?: number;
}

const ProfileScreen = () => {
  const { userId, chorespaceId, logOut } = useApp();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (!userId || !chorespaceId) return;

        const { data, error } = await supabase
          .from('chorespace_members')
          .select('user_id, first_name, email')
          .eq('user_id', userId)
          .eq('chorespace_id', chorespaceId)
          .single();

        if (error) throw error;

        // Get completed chores count
        const { count, error: countError } = await supabase
          .from('chores')
          .select('*', { count: 'exact', head: true })
          .eq('assigned_to', userId)
          .eq('status', 'completed');

        if (countError) throw countError;

        setProfile({
          id: data.user_id,
          first_name: data.first_name,
          email: data.email,
          chores_done: count || 0
        });
      } catch (error) {
        console.error('Error fetching profile:', error);
        Alert.alert('Error', 'Failed to load profile information');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId, chorespaceId]);

  const handleLogout = async () => {
    try {
      await logOut();
    } catch (error) {
      console.error('Error logging out:', error);
      Alert.alert('Error', 'Failed to log out');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Profile Section */}
        <View style={styles.section}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {profile?.first_name?.charAt(0).toUpperCase() || '?'}
              </Text>
            </View>
            <Text style={styles.name}>{profile?.first_name}</Text>
            <Text style={styles.email}>{profile?.email}</Text>
          </View>
        </View>

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile?.chores_done || 0}</Text>
              <Text style={styles.statLabel}>Chores Done</Text>
            </View>
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <TouchableOpacity style={styles.settingItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={colors.primary.dark} />
            <Text style={styles.settingText}>Log Out</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.primary.dark} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 20,
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 12,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 40,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  name: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    opacity: 0.7,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    opacity: 0.7,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
  },
  settingText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginLeft: 12,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Outfit-Regular',
    color: colors.primary.dark,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default ProfileScreen; 