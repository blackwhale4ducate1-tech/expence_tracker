import React from 'react';
import ScreenWithNav from '../components/ScreenWithNav';
import CalendarScreen from './CalendarScreen';

const CalendarWithNav = ({ navigation, route }) => {
  return (
    <ScreenWithNav navigation={navigation} currentRoute="Calendar">
      <CalendarScreen navigation={navigation} route={route} />
    </ScreenWithNav>
  );
};

export default CalendarWithNav;
