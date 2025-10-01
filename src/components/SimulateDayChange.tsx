import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { simulateDayChange } from '../utils/simulateDayChange';
import { colors } from '../theme';

interface Props {
  chorespaceId: string;
  onDayChange: () => void;
}

export const SimulateDayChange: React.FC<Props> = ({ chorespaceId, onDayChange }) => {
  const handleSimulateDayChange = async () => {
    try {
      const result = await simulateDayChange(chorespaceId);
      if (result.success) {
        onDayChange();
      } else {
        console.error('Failed to simulate day change:', result.error);
      }
    } catch (error) {
      console.error('Error simulating day change:', error);
    }
  };

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={handleSimulateDayChange}
    >
      <Text style={styles.buttonText}>Simulate Day Change</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary.main,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 8,
  },
  buttonText: {
    color: '#fff',
    fontFamily: 'Outfit-Bold',
    fontSize: 14,
  },
}); 