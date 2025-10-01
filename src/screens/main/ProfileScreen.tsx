import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { colors } from '../../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../../context/AppContext';

const ProfileScreen = () => {
  const navigation = useNavigation();
  const { session, logOut, avatarIcon, updateProfileAvatar } = useApp();
  const [selectedIcon, setSelectedIcon] = useState<string>(avatarIcon || 'person-circle');

  const iconOptions: string[] = [
    'person-circle',
    'happy',
    'sparkles',
    'planet',
    'rocket',
    'leaf',
    'paw',
    'bulb',
    'game-controller',
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={28} color={colors.primary.main} />
        </TouchableOpacity>
        <Text style={styles.title}>Profile</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Ionicons name={selectedIcon as any} size={80} color={colors.primary.main} />
          </View>
          <Text style={styles.name}>{session?.user?.user_metadata?.full_name || 'User'}</Text>
          <Text style={styles.email}>{session?.user?.email}</Text>
        </View>

        <View style={{ marginBottom: 24 }}>
          <Text style={styles.sectionLabel}>Choose an avatar</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.iconRow}
          >
            {iconOptions.map((icon) => {
              const isSelected = selectedIcon === icon;
              return (
                <TouchableOpacity
                  key={icon}
                  style={[styles.iconOption, isSelected && styles.iconOptionSelected]}
                  onPress={async () => {
                    setSelectedIcon(icon);
                    try { await updateProfileAvatar?.(icon); } catch {}
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={icon as any}
                    size={36}
                    color={isSelected ? colors.primary.contrast : colors.primary.dark}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <TouchableOpacity 
          style={styles.signOutButton}
          onPress={logOut}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.paper,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  backButton: {
    padding: 4,
  },
  placeholder: {
    width: 36,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  avatarContainer: {
    marginBottom: 16,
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
    color: colors.text.secondary,
  },
  signOutButton: {
    backgroundColor: colors.error.main,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 'auto',
  },
  signOutText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Outfit-SemiBold',
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: colors.primary.dark,
    marginBottom: 10,
    marginLeft: 2,
  },
  iconRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 6,
  },
  iconOption: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.background.default,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary.light,
  },
  iconOptionSelected: {
    backgroundColor: colors.primary.main,
    borderColor: colors.primary.main,
  },
});

export default ProfileScreen; 