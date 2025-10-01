import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { supabase } from '../config/supabase';
import { useApp } from '../context/AppContext';
import ChoreItem from '../components/ChoreItem';
// import { styles } from '../styles/styles'; // Uncomment and adjust if you have a styles file

const styles = {
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
};

const ChoresScreen = () => {
  const { userId } = useApp();
  const [chores, setChores] = useState<any[]>([]);
  const [recurringChores, setRecurringChores] = useState<any[]>([]);

  useEffect(() => {
    if (!userId) return;
    // Fetch regular chores
    supabase
      .from('chores')
      .select('*')
      .eq('assigned_to', userId)
      .then(({ data }) => setChores(data || []));

    // Fetch recurring chores
    supabase
      .from('recurring_chores')
      .select('*')
      .eq('assigned_to', userId)
      .then(({ data }) => setRecurringChores(data || []));
  }, [userId]);

  // Combine regular pending chores and recurring chores for To Do
  const toDoChores = [
    ...chores.filter(chore => chore.status === 'pending'),
    ...recurringChores.map(chore => ({ ...chore, isRecurring: true })),
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>To Do</Text>
        {toDoChores.length === 0 && <Text>No chores to do!</Text>}
        {toDoChores.map(chore => (
          <ChoreItem key={chore.id} chore={chore} isRecurring={chore.isRecurring} />
        ))}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Completed</Text>
        {chores.filter(chore => chore.status === 'completed').map(chore => (
          <ChoreItem key={chore.id} chore={chore} />
        ))}
      </View>
    </ScrollView>
  );
};

export default ChoresScreen; 