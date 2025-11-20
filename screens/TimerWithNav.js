import React from 'react';
import ScreenWithNav from '../components/ScreenWithNav';
import TimerScreen from './TimerScreen';

const TimerWithNav = ({ navigation, route }) => {
  return (
    <ScreenWithNav navigation={navigation} currentRoute="Timer">
      <TimerScreen navigation={navigation} route={route} />
    </ScreenWithNav>
  );
};

export default TimerWithNav;
