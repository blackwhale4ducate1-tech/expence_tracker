import React from 'react';
import ScreenWithNav from '../components/ScreenWithNav';
import DashboardScreen from './DashboardScreen';

const DashboardWithNav = ({ navigation, route }) => {
  return (
    <ScreenWithNav navigation={navigation} currentRoute="Dashboard">
      <DashboardScreen navigation={navigation} route={route} />
    </ScreenWithNav>
  );
};

export default DashboardWithNav;
