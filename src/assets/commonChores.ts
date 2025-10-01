export interface CommonChore {
  title: string;
  category: 'kitchen' | 'bathroom' | 'living' | 'bedroom' | 'general';
  keywords?: string[];
}

export const commonChores: CommonChore[] = [
  // Kitchen
  { title: 'Wash dishes', category: 'kitchen', keywords: ['dish', 'dishes', 'sink', 'plate', 'plates', 'dirty', 'utensils', 'cups', 'bowls'] },
  { title: 'Clean kitchen countertops', category: 'kitchen', keywords: ['counter', 'countertop', 'surface', 'kitchen', 'wipe', 'clean'] },
  { title: 'Take out trash', category: 'kitchen', keywords: ['trash', 'garbage', 'waste', 'bin', 'trashcan', 'plastic bag', 'rubbish'] },
  { title: 'Clean stove and oven', category: 'kitchen', keywords: ['stove', 'oven', 'burner', 'cooktop', 'range', 'kitchen', 'clean'] },
  { title: 'Mop kitchen floor', category: 'kitchen', keywords: ['mop', 'floor', 'kitchen', 'clean', 'tile', 'linoleum'] },

  // Bathroom
  { title: 'Clean toilet', category: 'bathroom', keywords: ['toilet', 'bathroom', 'clean', 'bowl', 'seat', 'flush'] },
  { title: 'Clean shower/bathtub', category: 'bathroom', keywords: ['shower', 'bathtub', 'bath', 'tub', 'bathroom', 'scrub'] },
  { title: 'Clean bathroom sink', category: 'bathroom', keywords: ['sink', 'bathroom', 'clean', 'faucet', 'basin'] },
  { title: 'Mop bathroom floor', category: 'bathroom', keywords: ['mop', 'floor', 'bathroom', 'tile', 'clean'] },
  { title: 'Replace bathroom towels', category: 'bathroom', keywords: ['towel', 'bathroom', 'replace', 'hang', 'dry'] },

  // Living Room
  { title: 'Vacuum living room', category: 'living', keywords: ['vacuum', 'carpet', 'rug', 'living room', 'floor', 'clean'] },
  { title: 'Dust furniture', category: 'living', keywords: ['dust', 'furniture', 'table', 'shelf', 'cabinet', 'clean', 'wipe'] },
  { title: 'Clean windows', category: 'living', keywords: ['window', 'glass', 'mirror', 'pane', 'clean'] },
  { title: 'Organize magazines/books', category: 'living', keywords: ['organize', 'magazine', 'book', 'shelf', 'living room', 'tidy'] },
  { title: 'Clean TV/electronics', category: 'living', keywords: ['tv', 'television', 'electronics', 'remote', 'screen', 'clean', 'wipe'] },

  // Bedroom
  { title: 'Make bed', category: 'bedroom', keywords: ['bed', 'mattress', 'pillow', 'sheets', 'blanket', 'make', 'tidy'] },
  { title: 'Change bed sheets', category: 'bedroom', keywords: ['bed', 'sheets', 'change', 'blanket', 'pillowcase', 'bedroom'] },
  { title: 'Vacuum bedroom', category: 'bedroom', keywords: ['vacuum', 'bedroom', 'carpet', 'rug', 'floor', 'clean'] },
  { title: 'Organize clothes', category: 'bedroom', keywords: ['organize', 'clothes', 'closet', 'wardrobe', 'fold', 'laundry'] },
  { title: 'Clean bedroom windows', category: 'bedroom', keywords: ['window', 'glass', 'bedroom', 'clean', 'pane'] },

  // General
  { title: 'Do laundry', category: 'general', keywords: ['laundry', 'clothes', 'wash', 'washing machine', 'dryer', 'fabric'] },
  { title: 'Fold and put away laundry', category: 'general', keywords: ['fold', 'laundry', 'clothes', 'put away', 'drawer', 'closet'] },
  { title: 'Clean mirrors', category: 'general', keywords: ['mirror', 'glass', 'clean', 'wipe', 'shine'] },
  { title: 'Water plants', category: 'general', keywords: ['plant', 'plants', 'flower', 'flowers', 'watering', 'garden', 'pot', 'pots'] },
  { title: 'Clean door handles and light switches', category: 'general', keywords: ['door handle', 'handle', 'light switch', 'switch', 'clean', 'wipe', 'disinfect'] }
]; 