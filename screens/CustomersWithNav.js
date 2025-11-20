import React from 'react';
import ScreenWithNav from '../components/ScreenWithNav';
import CustomersScreen from './CustomersScreen';

const CustomersWithNav = ({ navigation, route }) => {
  return (
    <ScreenWithNav navigation={navigation} currentRoute="Customers">
      <CustomersScreen navigation={navigation} route={route} />
    </ScreenWithNav>
  );
};

export default CustomersWithNav;
