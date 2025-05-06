// Utility to get the Ionicons icon name for a chore category
import { Ionicons } from '@expo/vector-icons';

export function getChoreIcon(category: string): keyof typeof Ionicons.glyphMap {
  switch (category) {
    case 'kitchen':
      return 'restaurant-outline';
    case 'bathroom':
      return 'water-outline';
    case 'living':
      return 'home-outline';
    case 'bedroom':
      return 'bed-outline';
    case 'general':
      return 'apps-outline';
    default:
      return 'checkmark-circle-outline';
  }
} 