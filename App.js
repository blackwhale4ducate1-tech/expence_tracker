import React from 'react';
import Toast from 'react-native-toast-message';

// Import new unified context
import { AppProvider } from './src/context/AppContext';

// Import main navigator
import AppNavigator from './src/navigation/AppNavigator';

function App() {
  return (
    <AppProvider>
      <AppNavigator />
      <Toast />
    </AppProvider>
  );
}

export default App;
