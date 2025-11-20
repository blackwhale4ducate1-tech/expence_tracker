import {View, Text, StyleSheet, StatusBar} from 'react-native';
import React, {useCallback} from 'react';
import {useFocusEffect, useNavigation, useTheme} from '@react-navigation/native';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import LottieView from 'lottie-react-native';
import {COLORS, FONTS} from '../constants';

export default function WelcomeScreen() {
  const navigation = useNavigation();
  const { colors, dark } = useTheme();

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        navigation.navigate('Login');
      }, 3000);

      return () => clearTimeout(timer);
    }, [navigation]),
  );

  return (
    <>
      <StatusBar backgroundColor={colors.primary} barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={[styles.container, { backgroundColor: colors.primary }]}>
        <View style={styles.animationContainer}>
          <LottieView
            style={styles.lottieStyle}
            source={require('../assets/images/splash.json')}
            autoPlay
            loop
          />
          <Text style={styles.overlayText}>Spendly</Text>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#157EF8',
  },
  animationContainer: {
    position: 'relative',
    width: wp('100%'),
    height: hp('100%'),
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottieStyle: {
    width: '100%',
    height: '100%',
  },
  overlayText: {
    position: 'absolute',
    textAlign: 'center',
    fontFamily: FONTS.italic,
    fontSize: hp('4%'),
    color: COLORS.white,
    zIndex: 10,
    letterSpacing: 1.5,
  },

});
