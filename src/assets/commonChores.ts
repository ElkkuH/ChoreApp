export interface CommonChore {
  title: string;
  category: 'kitchen' | 'bathroom' | 'living' | 'bedroom' | 'general';
}

export const commonChores: CommonChore[] = [
  // Kitchen
  { title: 'Wash dishes', category: 'kitchen' },
  { title: 'Clean kitchen countertops', category: 'kitchen' },
  { title: 'Take out trash', category: 'kitchen' },
  { title: 'Clean stove and oven', category: 'kitchen' },
  { title: 'Mop kitchen floor', category: 'kitchen' },

  // Bathroom
  { title: 'Clean toilet', category: 'bathroom' },
  { title: 'Clean shower/bathtub', category: 'bathroom' },
  { title: 'Clean bathroom sink', category: 'bathroom' },
  { title: 'Mop bathroom floor', category: 'bathroom' },
  { title: 'Replace bathroom towels', category: 'bathroom' },

  // Living Room
  { title: 'Vacuum living room', category: 'living' },
  { title: 'Dust furniture', category: 'living' },
  { title: 'Clean windows', category: 'living' },
  { title: 'Organize magazines/books', category: 'living' },
  { title: 'Clean TV/electronics', category: 'living' },

  // Bedroom
  { title: 'Make bed', category: 'bedroom' },
  { title: 'Change bed sheets', category: 'bedroom' },
  { title: 'Vacuum bedroom', category: 'bedroom' },
  { title: 'Organize clothes', category: 'bedroom' },
  { title: 'Clean bedroom windows', category: 'bedroom' },

  // General
  { title: 'Do laundry', category: 'general' },
  { title: 'Fold and put away laundry', category: 'general' },
  { title: 'Clean mirrors', category: 'general' },
  { title: 'Water plants', category: 'general' },
  { title: 'Clean door handles and light switches', category: 'general' }
]; 