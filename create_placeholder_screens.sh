#\!/bin/bash

# Create placeholder screen template
create_placeholder() {
    local file_path="$1"
    local screen_name="$2"
    local display_name="$3"
    
    cat > "$file_path" << SCREEN_EOF
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

const ${screen_name} = () => {
  const { colors, typography, spacing, createStyles } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    text: {
      ...typography.h6,
      color: colors.onBackground,
      textAlign: 'center',
    },
  }));

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.text}>${display_name}</Text>
      <Text style={styles.text}>Coming Soon...</Text>
    </SafeAreaView>
  );
};

export default ${screen_name};
SCREEN_EOF
}

# Create all placeholder screens
create_placeholder "src/screens/expenses/EditExpenseScreen.js" "EditExpenseScreen" "Edit Expense Screen"
create_placeholder "src/screens/expenses/ExpenseSummaryScreen.js" "ExpenseSummaryScreen" "Expense Summary Screen"
create_placeholder "src/screens/notes/NotesListScreen.js" "NotesListScreen" "Notes List Screen"
create_placeholder "src/screens/notes/AddNoteScreen.js" "AddNoteScreen" "Add Note Screen"
create_placeholder "src/screens/notes/NoteDetailScreen.js" "NoteDetailScreen" "Note Detail Screen"
create_placeholder "src/screens/skills/SkillsListScreen.js" "SkillsListScreen" "Skills List Screen"
create_placeholder "src/screens/skills/AddSkillScreen.js" "AddSkillScreen" "Add Skill Screen"
create_placeholder "src/screens/skills/SkillDetailScreen.js" "SkillDetailScreen" "Skill Detail Screen"
create_placeholder "src/screens/tasks/TasksDashboardScreen.js" "TasksDashboardScreen" "Tasks Dashboard Screen"
create_placeholder "src/screens/tasks/AddTaskScreen.js" "AddTaskScreen" "Add Task Screen"
create_placeholder "src/screens/tasks/TaskDetailScreen.js" "TaskDetailScreen" "Task Detail Screen"
create_placeholder "src/screens/settings/SettingsScreen.js" "SettingsScreen" "Settings Screen"
create_placeholder "src/screens/settings/AboutScreen.js" "AboutScreen" "About Screen"

echo "All placeholder screens created successfully\!"
