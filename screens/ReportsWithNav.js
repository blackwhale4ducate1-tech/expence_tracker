import React from 'react';
import ScreenWithNav from '../components/ScreenWithNav';
import ReportsScreen from './ReportsScreen';

const ReportsWithNav = ({ navigation, route }) => {
  return (
    <ScreenWithNav navigation={navigation} currentRoute="Reports">
      <ReportsScreen navigation={navigation} route={route} />
    </ScreenWithNav>
  );
};

export default ReportsWithNav;
