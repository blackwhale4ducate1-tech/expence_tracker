import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Vibration,
  Alert,
  ScrollView,
  PermissionsAndroid,
  Platform,
  Modal
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import Sound from 'react-native-sound';

const TimerScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [settings, setSettings] = useState({
    workDuration: 60,
    restDuration: 20,
    repetitions: 10,
    vibrationEnabled: true,
    warningBeepEnabled: true,
    alarmTone: 'beep',
    countdownSound: true
  });

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSet, setCurrentSet] = useState(1);
  const [isWorkPhase, setIsWorkPhase] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [showSettings, setShowSettings] = useState(false);
  const [showAlarmTones, setShowAlarmTones] = useState(false);
  const [customAlarmTones, setCustomAlarmTones] = useState([]);
  const [isRestAlarmPlaying, setIsRestAlarmPlaying] = useState(false);

  const intervalRef = useRef(null);
  const soundRef = useRef(null);
  const restAlarmIntervalRef = useRef(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        await loadSettings();
        await loadCustomAlarmTones();
        console.log('✅ Timer screen initialized successfully');
      } catch (error) {
        console.error('❌ App initialization error:', error);
      }
    };
    
    initializeApp();
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (restAlarmIntervalRef.current) clearInterval(restAlarmIntervalRef.current);
      if (soundRef.current) soundRef.current.release();
    };
  }, []);

  const loadSettings = async () => {
    try {
      const savedSettings = await StorageService.getTimerSettings();
      if (savedSettings) {
        setSettings(savedSettings);
        setTimeRemaining(savedSettings.workDuration);
      }
    } catch (error) {
      console.error('Load timer settings error:', error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      await StorageService.saveTimerSettings(newSettings);
      setSettings(newSettings);
      Toast.show({
        type: 'success',
        text1: 'Settings Saved',
        text2: 'Timer settings updated successfully'
      });
    } catch (error) {
      console.error('Save timer settings error:', error);
    }
  };

  const loadCustomAlarmTones = async () => {
    try {
      const tones = await StorageService.getCustomAlarmTones();
      setCustomAlarmTones(tones || []);
    } catch (error) {
      console.error('Load custom alarm tones error:', error);
    }
  };

  const handleAddCustomAlarmTone = async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.audio],
        copyTo: 'documentDirectory'
      });

      if (result.fileCopyUri) {
        const fileName = `alarm_${Date.now()}_${result.name}`;
        const destinationPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
        
        await RNFS.copyFile(result.fileCopyUri, destinationPath);
        
        const newTone = {
          id: Date.now().toString(),
          name: result.name.replace(/\.[^/.]+$/, ''), // Remove extension
          path: destinationPath,
          originalName: result.name,
          addedAt: new Date().toISOString()
        };

        const updatedTones = [...customAlarmTones, newTone];
        await StorageService.saveCustomAlarmTones(updatedTones);
        setCustomAlarmTones(updatedTones);

        Toast.show({
          type: 'success',
          text1: 'Alarm Tone Added',
          text2: `${newTone.name} added successfully`
        });
      }
    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
        console.log('User cancelled file picker');
      } else {
        console.error('Add custom alarm tone error:', error);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to add alarm tone'
        });
      }
    }
  };

  const handleDeleteCustomAlarmTone = async (toneId) => {
    try {
      const tone = customAlarmTones.find(t => t.id === toneId);
      if (!tone) return;

      Alert.alert(
        'Delete Alarm Tone',
        `Are you sure you want to delete "${tone.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                // Delete file
                await RNFS.unlink(tone.path);
                
                // Update list
                const updatedTones = customAlarmTones.filter(t => t.id !== toneId);
                await StorageService.saveCustomAlarmTones(updatedTones);
                setCustomAlarmTones(updatedTones);

                // Reset to default if current tone was deleted
                if (settings.alarmTone === toneId) {
                  const updatedSettings = { ...settings, alarmTone: 'beep' };
                  setSettings(updatedSettings);
                  await StorageService.saveTimerSettings(updatedSettings);
                }

                Toast.show({
                  type: 'success',
                  text1: 'Alarm Tone Deleted',
                  text2: 'Tone removed successfully'
                });
              } catch (deleteError) {
                console.error('Delete alarm tone error:', deleteError);
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: 'Failed to delete alarm tone'
                });
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Delete custom alarm tone error:', error);
    }
  };

  const playCustomAlarmTone = async (tonePath) => {
    try {
      // Stop any existing sound first
      if (soundRef.current) {
        soundRef.current.stop();
        soundRef.current.release();
        soundRef.current = null;
      }
      
      const sound = new Sound(tonePath, '', (error) => {
        if (error) {
          console.log('Failed to load sound', error);
          return;
        }
        
        soundRef.current = sound;
        
        // Set looping for rest alarm
        if (isRestAlarmPlaying) {
          sound.setNumberOfLoops(-1); // Loop indefinitely
          console.log('🔁 Setting alarm to loop for rest period');
        }
        
        sound.play((success) => {
          if (success) {
            console.log('Successfully played sound');
          } else {
            console.log('Playback failed');
          }
          // Don't release immediately, keep reference for stopping
        });
      });
    } catch (error) {
      console.error('Play custom alarm tone error:', error);
    }
  };

  const stopAllSounds = () => {
    try {
      // Stop any playing custom sounds
      if (soundRef.current) {
        soundRef.current.stop();
        soundRef.current.release();
        soundRef.current = null;
        console.log('✅ Stopped custom alarm tone');
      }
      
      // Stop rest alarm interval
      if (restAlarmIntervalRef.current) {
        clearInterval(restAlarmIntervalRef.current);
        restAlarmIntervalRef.current = null;
        console.log('✅ Stopped rest alarm interval');
      }
      
      // Stop system vibration
      Vibration.cancel();
      console.log('✅ Stopped vibration');
    } catch (error) {
      console.log('❌ Error stopping sounds:', error);
    }
  };

  const startContinuousRestAlarm = () => {
    console.log('🔔 Starting continuous rest alarm');
    
    // Clear any existing rest alarm interval
    if (restAlarmIntervalRef.current) {
      clearInterval(restAlarmIntervalRef.current);
      restAlarmIntervalRef.current = null;
    }
    
    // Play initial rest alarm
    playSound('rest_alarm_single');
    
    // Set up interval to repeat the alarm every 3 seconds during rest
    restAlarmIntervalRef.current = setInterval(() => {
      if (isRestAlarmPlaying && !isWorkPhase) {
        console.log('🔔 Playing rest alarm beep');
        playSound('rest_alarm_single');
      } else {
        // Stop the interval if rest phase is over
        if (restAlarmIntervalRef.current) {
          clearInterval(restAlarmIntervalRef.current);
          restAlarmIntervalRef.current = null;
          console.log('✅ Rest alarm interval stopped - phase changed');
        }
      }
    }, 3000); // Play alarm every 3 seconds
  };

  const getAlarmToneName = () => {
    const customTone = customAlarmTones.find(t => t.id === settings.alarmTone);
    if (customTone) {
      return customTone.name;
    }
    
    const builtInTones = {
      'beep': 'Beep',
      'buzz': 'Buzz',
      'pulse': 'Pulse',
      'long': 'Long'
    };
    
    return builtInTones[settings.alarmTone] || 'Beep';
  };

  const safeVibrate = async (pattern) => {
    if (Platform.OS !== 'android') {
      // iOS - just vibrate without permission check
      try {
        Vibration.vibrate(pattern);
        return true;
      } catch (error) {
        console.log('❌ iOS vibration error:', error);
        return false;
      }
    }
    
    // Android - try to vibrate with fallback
    try {
      // First try to vibrate directly (works if permission is already granted)
      Vibration.vibrate(pattern);
      console.log('✅ Vibration successful');
      return true;
    } catch (error) {
      console.log('⚠️ Direct vibration failed, trying with permission request:', error);
      
      try {
        // If direct vibration fails, try to request permission
        if (PermissionsAndroid && PermissionsAndroid.PERMISSIONS && PermissionsAndroid.PERMISSIONS.VIBRATE) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.VIBRATE,
            {
              title: 'Vibration Permission',
              message: 'This app needs vibration permission for timer alerts.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            Vibration.vibrate(pattern);
            console.log('✅ Vibration successful after permission grant');
            return true;
          } else {
            console.log('❌ Vibration permission denied');
            return false;
          }
        } else {
          console.log('❌ PermissionsAndroid not available');
          return false;
        }
      } catch (permissionError) {
        console.log('❌ Permission request failed:', permissionError);
        return false;
      }
    }
  };

  const playSound = async (type = 'alarm') => {
    // Play vibration if enabled
    if (settings.vibrationEnabled) {
      let pattern;
      
      if (type === 'warning') {
        pattern = [200, 100, 200];
      } else if (type === 'countdown') {
        pattern = 100;
      } else {
        pattern = 500;
      }
      
      const vibrationSuccess = await safeVibrate(pattern);
      
      if (!vibrationSuccess) {
        console.log('⚠️ Vibration not available, continuing without vibration');
      }
    }
    
    // Initialize and play sound
    try {
      Sound.setCategory('Playback');
      
      // Play different sounds based on alarm tone setting
      if (type === 'warning' && settings.warningBeepEnabled) {
        console.log('🔊 Playing warning sound');
        // For warning, just use a simple vibration pattern
      } else if (type === 'alarm') {
        console.log(`🔊 Playing phase completion alarm: ${settings.alarmTone}`);
        
        // Check if it's a custom tone
        const customTone = customAlarmTones.find(t => t.id === settings.alarmTone);
        if (customTone) {
          await playCustomAlarmTone(customTone.path);
        } else {
          // Use vibration patterns as built-in "tones"
          if (settings.vibrationEnabled) {
            const patterns = {
              'beep': [0, 200, 100, 200, 100, 200],
              'buzz': [0, 500, 200, 500, 200, 500],
              'pulse': [0, 100, 50, 100, 50, 100, 50, 100],
              'long': [0, 1000, 200, 1000]
            };
            
            const pattern = patterns[settings.alarmTone] || patterns['beep'];
            await safeVibrate(pattern);
          }
        }
      } else if (type === 'rest_alarm_single') {
        console.log('🔊 Playing single rest alarm beep');
        
        // Play a single rest alarm beep (used in continuous loop)
        const customTone = customAlarmTones.find(t => t.id === settings.alarmTone);
        if (customTone) {
          // For custom tones, play once
          await playCustomAlarmTone(customTone.path);
        } else {
          // Use single vibration pattern for rest
          if (settings.vibrationEnabled) {
            const restPatterns = {
              'beep': [0, 400, 200, 400],
              'buzz': [0, 600, 200, 600],
              'pulse': [0, 200, 100, 200, 100, 200],
              'long': [0, 800]
            };
            
            const pattern = restPatterns[settings.alarmTone] || restPatterns['beep'];
            await safeVibrate(pattern);
          }
        }
      } else if (type === 'work_start') {
        console.log('🔊 Playing work start signal');
        // Quick work start beep
        await safeVibrate([0, 100, 50, 100]);
      } else if (type === 'countdown' && settings.countdownSound) {
        console.log('🔊 Playing countdown sound');
        // Short countdown beep
        await safeVibrate(150);
      } else if (type === 'celebration') {
        console.log('🎉 Playing celebration sound');
        // Celebration pattern
        await safeVibrate([0, 200, 100, 200, 100, 400, 100, 200]);
      }
    } catch (error) {
      console.log('❌ Sound play error:', error);
    }
  };

  const startTimer = () => {
    console.log('🏁 Starting automatic workout timer');
    setIsRunning(true);
    setIsPaused(false);
    setCurrentSet(1);
    setIsWorkPhase(true);
    setTimeRemaining(settings.workDuration);

    // Start the work interval
    startWorkInterval();
  };

  const handlePhaseComplete = (completedPhase) => {
    console.log(`🔄 Phase complete - Completed: ${completedPhase.toUpperCase()}, Set: ${currentSet}/${settings.repetitions}`);
    
    // Stop the current interval first
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    // Stop any ongoing sounds/vibrations
    stopAllSounds();
    setIsRestAlarmPlaying(false);

    if (completedPhase === 'work') {
      // WORK PHASE COMPLETE - Switch to REST phase
      console.log(`💪 WORK SET ${currentSet} COMPLETE - Starting REST phase`);
      setIsWorkPhase(false);
      setTimeRemaining(settings.restDuration);
      
      // Start continuous rest alarm
      setIsRestAlarmPlaying(true);
      startContinuousRestAlarm();
      
      // Start rest timer automatically
      setTimeout(() => {
        console.log('😴 AUTO-STARTING REST TIMER');
        startRestInterval();
      }, 200);
      
    } else if (completedPhase === 'rest') {
      // REST PHASE COMPLETE - Move to next work set or finish
      console.log(`😴 REST COMPLETE after set ${currentSet}`);
      
      // Stop rest alarm completely
      stopAllSounds();
      setIsRestAlarmPlaying(false);
      
      if (currentSet >= settings.repetitions) {
        // All sets complete - workout finished
        console.log(`🎉 WORKOUT COMPLETE! Finished ${settings.repetitions} sets`);
        handleWorkoutComplete();
      } else {
        // Start next work set
        const nextSet = currentSet + 1;
        console.log(`🔄 STARTING WORK SET ${nextSet} of ${settings.repetitions}`);
        
        setCurrentSet(nextSet);
        setIsWorkPhase(true);
        setTimeRemaining(settings.workDuration);
        
        // Work start signal
        setTimeout(() => {
          playSound('work_start');
        }, 500);
        
        // Start work timer automatically
        setTimeout(() => {
          console.log(`▶️ AUTO-STARTING WORK SET ${nextSet}`);
          startWorkInterval();
        }, 800); // Longer delay to ensure state updates
      }
    }
  };

  const handleWorkoutComplete = () => {
    // Stop timer and all sounds
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    stopAllSounds();
    
    setIsRunning(false);
    setIsPaused(false);
    
    console.log('🎉 Workout completed!');
    
    // Play completion celebration sound
    setTimeout(() => {
      playSound('celebration');
    }, 500);
    
    Alert.alert(
      'Workout Complete! 🎉',
      `Congratulations! You completed ${settings.repetitions} sets!\n\nGreat job on your workout!`,
      [{ text: 'Awesome!', onPress: resetTimer }]
    );
  };

  const pauseTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    // Stop any ongoing sounds when pausing
    stopAllSounds();
    setIsRestAlarmPlaying(false);
    setIsPaused(true);
    console.log('⏸️ Timer paused');
  };

  const startWorkInterval = () => {
    console.log(`▶️ STARTING WORK INTERVAL - Set ${currentSet}, Duration: ${settings.workDuration}s`);
    
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    // Force immediate state update
    console.log(`▶️ Current time remaining: ${timeRemaining}`);
    
    intervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;
        console.log(`▶️ WORK COUNTDOWN: ${prev} -> ${newTime}s remaining`);
        
        if (newTime <= 0) {
          console.log('⏰ WORK TIME UP - Completing work phase');
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          handlePhaseComplete('work'); // Pass phase type
          return 0;
        }
        
        // Warning beep 4 seconds before end
        if (newTime === 3 && settings.warningBeepEnabled) {
          playSound('warning');
        }
        
        // Countdown sounds for last 3 seconds
        if (newTime <= 3 && newTime > 0 && settings.countdownSound) {
          playSound('countdown');
        }
        
        return newTime;
      });
    }, 1000);
    
    console.log('✅ Work interval started successfully');
  };

  const startRestInterval = () => {
    console.log(`😴 STARTING REST INTERVAL - Duration: ${settings.restDuration}s`);
    
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    // Force immediate state update
    console.log(`😴 Current time remaining: ${timeRemaining}`);
    
    intervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;
        console.log(`😴 REST COUNTDOWN: ${prev} -> ${newTime}s remaining`);
        
        if (newTime <= 0) {
          console.log('⏰ REST TIME UP - Completing rest phase');
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          handlePhaseComplete('rest'); // Pass phase type
          return 0;
        }
        
        return newTime;
      });
    }, 1000);
    
    console.log('✅ Rest interval started successfully');
  };

  const resumeTimer = () => {
    setIsPaused(false);
    console.log('▶️ Timer resumed');
    
    if (isWorkPhase) {
      startWorkInterval();
    } else {
      startRestInterval();
      // Resume rest alarm if we were in rest phase
      if (!isRestAlarmPlaying) {
        setIsRestAlarmPlaying(true);
        startContinuousRestAlarm();
      }
    }
  };

  const resetTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    // Stop all sounds when resetting
    stopAllSounds();
    setIsRestAlarmPlaying(false);
    
    setIsRunning(false);
    setIsPaused(false);
    setCurrentSet(1);
    setIsWorkPhase(true);
    setTimeRemaining(settings.workDuration);
    
    console.log('🔄 Timer reset to initial state');
  };

  const skipToNext = () => {
    console.log('⏭️ Skipping to next phase');
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    // Determine which phase is currently running to skip correctly
    const currentPhase = isWorkPhase ? 'work' : 'rest';
    console.log(`⏭️ Skipping ${currentPhase} phase`);
    handlePhaseComplete(currentPhase);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const SettingsPanel = () => (
    <View style={[styles.settingsPanel, { backgroundColor: colors.card }]}>
      <Text style={[styles.settingsTitle, { color: colors.text }]}>Timer Settings</Text>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Work Duration (seconds)</Text>
        <View style={styles.settingControls}>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, workDuration: Math.max(10, settings.workDuration - 10) })}
          >
            <Icon name="minus" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={[styles.settingValue, { color: colors.text }]}>{settings.workDuration}s</Text>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, workDuration: settings.workDuration + 10 })}
          >
            <Icon name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Rest Duration (seconds)</Text>
        <View style={styles.settingControls}>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, restDuration: Math.max(5, settings.restDuration - 5) })}
          >
            <Icon name="minus" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={[styles.settingValue, { color: colors.text }]}>{settings.restDuration}s</Text>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, restDuration: settings.restDuration + 5 })}
          >
            <Icon name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Number of Sets</Text>
        <View style={styles.settingControls}>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, repetitions: Math.max(1, settings.repetitions - 1) })}
          >
            <Icon name="minus" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={[styles.settingValue, { color: colors.text }]}>{settings.repetitions}</Text>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: colors.primary }]}
            onPress={() => saveSettings({ ...settings, repetitions: settings.repetitions + 1 })}
          >
            <Icon name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Vibration</Text>
        <TouchableOpacity
          style={[styles.toggle, { backgroundColor: settings.vibrationEnabled ? colors.primary : colors.border }]}
          onPress={() => saveSettings({ ...settings, vibrationEnabled: !settings.vibrationEnabled })}
        >
          <View style={[styles.toggleThumb, { 
            backgroundColor: '#fff',
            transform: [{ translateX: settings.vibrationEnabled ? 20 : 0 }]
          }]} />
        </TouchableOpacity>
      </View>

      <View style={styles.settingRow}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Warning Beep</Text>
        <TouchableOpacity
          style={[styles.toggle, { backgroundColor: settings.warningBeepEnabled ? colors.primary : colors.border }]}
          onPress={() => saveSettings({ ...settings, warningBeepEnabled: !settings.warningBeepEnabled })}
        >
          <View style={[styles.toggleThumb, { 
            backgroundColor: '#fff',
            transform: [{ translateX: settings.warningBeepEnabled ? 20 : 0 }]
          }]} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.alarmToneButton, { backgroundColor: colors.background, borderColor: colors.border }]}
        onPress={() => setShowAlarmTones(true)}
      >
        <Icon name="music-note" size={20} color={colors.primary} />
        <Text style={[styles.alarmToneButtonText, { color: colors.text }]}>
          Select Alarm Tone ({getAlarmToneName()})
        </Text>
        <Icon name="chevron-right" size={20} color={colors.text + '60'} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Interval Timer</Text>
        <TouchableOpacity onPress={() => setShowSettings(!showSettings)} style={styles.settingsButton}>
          <Icon name="cog" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {showSettings && <SettingsPanel />}

        <View style={styles.timerContainer}>
          {/* Phase Indicator */}
          <View style={[styles.phaseIndicator, { 
            backgroundColor: isWorkPhase ? '#4FAE5A20' : '#3b82f620' 
          }]}>
            <Icon 
              name={isWorkPhase ? 'dumbbell' : 'coffee'} 
              size={32} 
              color={isWorkPhase ? '#4FAE5A' : '#3b82f6'} 
            />
            <Text style={[styles.phaseText, { 
              color: isWorkPhase ? '#4FAE5A' : '#3b82f6' 
            }]}>
              {isWorkPhase ? 'WORK' : 'REST'}
            </Text>
          </View>

          {/* Set Counter */}
          <Text style={[styles.setCounter, { color: colors.text }]}>
            Set {currentSet} of {settings.repetitions}
          </Text>

          {/* Timer Display */}
          <View style={[styles.timerCircle, { borderColor: colors.primary }]}>
            <Text style={[styles.timerText, { color: colors.text }]}>
              {formatTime(timeRemaining)}
            </Text>
          </View>

          {/* Progress Bar */}
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View 
              style={[styles.progressFill, { 
                backgroundColor: colors.primary,
                width: `${(currentSet / settings.repetitions) * 100}%`
              }]} 
            />
          </View>

          {/* Control Buttons */}
          <View style={styles.controls}>
            {!isRunning ? (
              <TouchableOpacity
                style={[styles.mainButton, { backgroundColor: colors.primary }]}
                onPress={startTimer}
              >
                <Icon name="play" size={40} color="#fff" />
              </TouchableOpacity>
            ) : isPaused ? (
              <>
                <TouchableOpacity
                  style={[styles.secondaryButton, { backgroundColor: colors.primary }]}
                  onPress={resumeTimer}
                >
                  <Icon name="play" size={32} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, { backgroundColor: '#f95f5f' }]}
                  onPress={resetTimer}
                >
                  <Icon name="stop" size={32} color="#fff" />
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.secondaryButton, { backgroundColor: '#ffc74f' }]}
                  onPress={pauseTimer}
                >
                  <Icon name="pause" size={32} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, { backgroundColor: colors.primary }]}
                  onPress={skipToNext}
                >
                  <Icon name="skip-next" size={32} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, { backgroundColor: '#f95f5f' }]}
                  onPress={resetTimer}
                >
                  <Icon name="stop" size={32} color="#fff" />
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Stats */}
          <View style={styles.stats}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Icon name="clock-outline" size={24} color={colors.primary} />
              <Text style={[styles.statValue, { color: colors.text }]}>
                {formatTime(settings.workDuration * settings.repetitions + settings.restDuration * (settings.repetitions - 1))}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Total Time</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Icon name="fire" size={24} color="#f95f5f" />
              <Text style={[styles.statValue, { color: colors.text }]}>
                {settings.workDuration * settings.repetitions}s
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Work Time</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Icon name="coffee" size={24} color="#3b82f6" />
              <Text style={[styles.statValue, { color: colors.text }]}>
                {settings.restDuration * (settings.repetitions - 1)}s
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Rest Time</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Alarm Tones Modal */}
      <Modal
        visible={showAlarmTones}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAlarmTones(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Alarm Tone</Text>
              <TouchableOpacity onPress={() => setShowAlarmTones(false)}>
                <Icon name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Built-in Tones */}
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Built-in Tones</Text>
              {['beep', 'buzz', 'pulse', 'long'].map((tone) => (
                <TouchableOpacity
                  key={tone}
                  style={[styles.toneItem, { 
                    backgroundColor: settings.alarmTone === tone ? colors.primary + '20' : colors.background,
                    borderColor: settings.alarmTone === tone ? colors.primary : colors.border
                  }]}
                  onPress={() => {
                    saveSettings({ ...settings, alarmTone: tone });
                    playSound('alarm');
                  }}
                >
                  <Icon 
                    name={settings.alarmTone === tone ? "radiobox-marked" : "radiobox-blank"} 
                    size={20} 
                    color={settings.alarmTone === tone ? colors.primary : colors.text + '60'} 
                  />
                  <Text style={[styles.toneItemText, { color: colors.text }]}>
                    {tone.charAt(0).toUpperCase() + tone.slice(1)}
                  </Text>
                  <TouchableOpacity
                    style={styles.playButton}
                    onPress={() => playSound('alarm')}
                  >
                    <Icon name="play" size={16} color={colors.primary} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}

              {/* Custom Tones */}
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Custom Tones</Text>
                <TouchableOpacity
                  style={[styles.addToneButton, { backgroundColor: colors.primary }]}
                  onPress={handleAddCustomAlarmTone}
                >
                  <Icon name="plus" size={16} color="#fff" />
                </TouchableOpacity>
              </View>

              {customAlarmTones.length > 0 ? (
                customAlarmTones.map((tone) => (
                  <TouchableOpacity
                    key={tone.id}
                    style={[styles.toneItem, { 
                      backgroundColor: settings.alarmTone === tone.id ? colors.primary + '20' : colors.background,
                      borderColor: settings.alarmTone === tone.id ? colors.primary : colors.border
                    }]}
                    onPress={() => {
                      saveSettings({ ...settings, alarmTone: tone.id });
                      playCustomAlarmTone(tone.path);
                    }}
                  >
                    <Icon 
                      name={settings.alarmTone === tone.id ? "radiobox-marked" : "radiobox-blank"} 
                      size={20} 
                      color={settings.alarmTone === tone.id ? colors.primary : colors.text + '60'} 
                    />
                    <View style={styles.toneInfo}>
                      <Text style={[styles.toneItemText, { color: colors.text }]}>{tone.name}</Text>
                      <Text style={[styles.toneItemSubtext, { color: colors.text + '60' }]}>
                        Added {new Date(tone.addedAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.playButton}
                      onPress={() => playCustomAlarmTone(tone.path)}
                    >
                      <Icon name="play" size={16} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDeleteCustomAlarmTone(tone.id)}
                    >
                      <Icon name="delete" size={16} color="#f95f5f" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyTones}>
                  <Icon name="music-note-off" size={48} color={colors.text + '40'} />
                  <Text style={[styles.emptyTonesText, { color: colors.text + '60' }]}>
                    No custom tones added yet
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 50,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  settingsButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  settingsPanel: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 12,
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 14,
    flex: 1,
  },
  settingControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingValue: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 16,
    minWidth: 50,
    textAlign: 'center',
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  alarmToneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginTop: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  alarmToneButtonText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
  },
  timerContainer: {
    paddingHorizontal: 20,
    paddingTop: 40,
    alignItems: 'center',
  },
  phaseIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginBottom: 20,
  },
  phaseText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  setCounter: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 30,
  },
  timerCircle: {
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  timerText: {
    fontSize: 72,
    fontWeight: 'bold',
  },
  progressBar: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    marginBottom: 40,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    gap: 16,
  },
  mainButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 16,
  },
  addToneButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  toneItemText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  toneInfo: {
    flex: 1,
    marginLeft: 12,
  },
  toneItemSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  playButton: {
    padding: 8,
    marginRight: 4,
  },
  deleteButton: {
    padding: 8,
  },
  emptyTones: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTonesText: {
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
});

export default TimerScreen;