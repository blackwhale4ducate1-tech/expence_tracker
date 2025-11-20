import React from 'react';
import Toast from 'react-native-toast-message';
import { AppProvider } from './src/context/AppContext';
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
