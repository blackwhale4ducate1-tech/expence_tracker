import {
    Button,
    Text,
    View,
    StyleSheet,
    Dimensions,
    Image,
    TouchableOpacity,
  } from 'react-native';
  import React from 'react';
  import Modal from 'react-native-modal';
 import { COLORS,FONTS } from '../constants';
  const screenWidth = Dimensions.get('window').width;
  import {useNavigation} from '@react-navigation/native';
  import LottieView from 'lottie-react-native';

  function FailureModal({onClose, isOpen, message}) {
    const navigation =useNavigation();
  
    const handleDoneClick = () => {
      onClose();
  
      if (redirectTo) {
     navigation.navigate(redirectTo)
      }
    };

    return (
      <View style={{flex: 1}}>
        <Modal isVisible={isOpen}>
          <View style={styles.modalContainer}>
            <View>
              <LottieView
                style={styles.lottieStyle}
                source={require('../assets/images/error.json')}
                autoPlay={true}
                loop
              />
            </View>
            <View>
              <Text
                style={{
                  color: COLORS.black,
                  fontSize: 14,
                  textAlign: 'center',
                  textTransform: 'capitalize',
                  paddingHorizontal: 15,
                  fontWeight:700,
                  fontFamily:FONTS.regular,
                }}>
                {message}
              </Text>
            </View>
            <View style={styles.btncontain}>
              <TouchableOpacity onPress={handleDoneClick} style={styles.register}>
                <Text
                  style={{
                    color: COLORS.white,
                    fontSize: 18,
                    fontFamily:FONTS.regular,
                  }}>
                  Done
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }
  
  const styles = StyleSheet.create({
    modalContainer: {
      backgroundColor: COLORS.white,
      width: screenWidth * 0.9,
      borderRadius: 15,
      height: 400,
      flexDirection: 'column',
      justifyContent: 'space-evenly',
      alignItems: 'center',
    },
    lottieStyle: {
      width: 200,
      height: 200,
    },
    btncontain: {
      marginBottom:20,
    },
    register: {
      borderRadius:4,
      backgroundColor: COLORS.white,
      width: screenWidth * 0.6,
      height: 50,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
  export default FailureModal;
  