import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getChoreIcon } from './getChoreIcon';
import { colors } from '../theme';

type Variant = 'default' | 'quick-complete';

interface Props {
  title: string;
  category: string;
  effort: number;
  completed?: boolean;
  onPress: () => void;
  variant?: Variant;
}

const ReusableChoreItem: React.FC<Props> = ({
  title,
  category,
  effort,
  completed = false,
  onPress,
  variant = 'default',
}) => {
  const theme = useTheme();

  const getEffortIcon = (value: number) => {
    switch (value) {
      case 1:
        return 'leaf-outline';
      case 2:
        return 'fitness-outline';
      case 3:
        return 'barbell-outline';
      default:
        return 'leaf-outline';
    }
  };

  const getEffortColor = (value: number) => {
    switch (value) {
      case 1:
        return '#27ae60';
      case 2:
        return '#f1c40f';
      case 3:
        return '#e74c3c';
      default:
        return '#27ae60';
    }
  };

  return (
    <View style={[styles.choreItem, variant === 'quick-complete' && styles.quickItem]}> 
      <View style={styles.choreContent}>
        <Ionicons
          name={getChoreIcon(category)}
          size={variant === 'quick-complete' ? 20 : 24}
          color={colors.primary.dark}
          style={styles.choreIcon}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.choreTitle}>{title}</Text>
          {variant === 'quick-complete' && (
            <Text style={{
              fontFamily: 'Outfit-Regular',
              fontSize: 12,
              color: theme.colors.text.secondary,
              marginTop: 2,
            }}>{category}</Text>
          )}
        </View>
      </View>
      <View style={styles.rightSection}>
        <Ionicons
          name={getEffortIcon(effort)}
          size={18}
          color={getEffortColor(effort)}
          style={{ marginRight: 8, opacity: 0.7 }}
        />
        <TouchableOpacity
          style={styles.doneButton}
          onPress={onPress}
          disabled={completed}
          activeOpacity={0.85}
        >
          <View
            style={[styles.doneButtonContainer, {
              backgroundColor: completed ? '#4CAF50' : 'white',
              borderColor: completed ? '#4CAF50' : '#CCCCCC',
            }]}
          >
            <Ionicons
              name="checkmark-circle"
              size={24}
              color={completed ? 'white' : '#CCCCCC'}
            />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  choreItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.background.default,
    borderRadius: 12,
    marginBottom: 10,
  },
  quickItem: {
    borderWidth: 1,
    borderColor: colors.primary.main,
  },
  choreContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  choreIcon: {
    marginRight: 12,
  },
  choreTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: colors.primary.dark,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doneButton: {
    padding: 4,
  },
  doneButtonContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.21,
    shadowRadius: 0,
    elevation: 2,
    backgroundColor: 'white',
  },
});

export default ReusableChoreItem;



