import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  StatusBar,
  RefreshControl,
  Platform,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS, FONTS } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Formik } from 'formik';
import { LoginSchema } from '../components/Validations';
import axios from 'axios';
import { BASE_URL } from '../env';
import Toast from 'react-native-toast-message';
import { Button } from 'react-native-paper';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import LottieView from 'lottie-react-native';
import Feather from 'react-native-vector-icons/Feather';


export default function Login() {
  const navigation = useNavigation();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formValues, setFormValues] = useState({
    phoneNumber: '',
    password: '',
  });


  const handleSubmit = async (formData) => {
    // console.log('Form Data:', formData); // Log the form data
    
    setLoading(true);
    try {
      const response = await axios.post(`${BASE_URL}/api/login`, formData);

       console.log('Login successful:', response.data);
       
      // Persist tokens and identifiers expected by the app
      await AsyncStorage.setItem('userToken', response.data.token);
      await AsyncStorage.setItem('authToken', response.data.token);
      await AsyncStorage.setItem('userInfo', JSON.stringify(response.data.user));
      await AsyncStorage.setItem('userId', response.data.user.userId);

      // const privateKey = await AsyncStorage.getItem('privateKey');
      // console.log('Private Key:', privateKey); 
      

      // if (!privateKey) {
      // Alert.alert('Private Key Missing')
      // }



      Toast.show({
        type: 'success',
        text1: response.data.message,
        position: 'bottom',
      });

      navigation.navigate('Home');
     
    } catch (error) {
      // console.log('Error Response:', error.response);
      Toast.show({
        type: 'error',
        text1: error.response?.data?.message || 'An error occurred',
        position: 'bottom',
      });
    } finally {
      setLoading(false);
    }
  };

  // const handleSubmit = async (formData) => {
  //   setLoading(true);
  //   try {
  //     const response = await axios.post(`${BASE_URL}/api/login`, formData);
  //     console.log('Login successful:', response.data);
      
  //     // Store user data first
  //     await AsyncStorage.setItem('userToken', response.data.token);
  //     await AsyncStorage.setItem('userInfo', JSON.stringify(response.data.user));
  
  //     // Then check for private key
  //     const privateKey = await AsyncStorage.getItem('privateKey');
  //     console.log('Private Key:', privateKey); 
      
  //     if (!privateKey) {
  //       Alert.alert(
  //         'Private Key Missing',
  //         'You need to set up your private key before proceeding.',
  //         [
  //           {
  //             text: 'OK',
  //             onPress: () => {
  //               // Navigate to key setup screen instead of Home
  //               navigation.navigate('KeySetup'); // Replace with your actual key setup screen name
  //             }
  //           }
  //         ]
  //       );
  //       return; // Exit the function to prevent navigation to Home
  //     }
  
  //     Toast.show({
  //       type: 'success',
  //       text1: response.data.message,
  //       position: 'bottom',
  //     });
  
  //     // Only navigate to Home if private key exists
  //     navigation.navigate('Home');
      
  //   } catch (error) {
  //     Toast.show({
  //       type: 'error',
  //       text1: error.response?.data?.message || 'An error occurred',
  //       position: 'bottom',
  //     });
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const onRefresh = () => {
    setRefreshing(true);
    setFormValues({ username: '', phoneNumber: '' });
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  return (
    <>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      <Formik
        validationSchema={LoginSchema}
        initialValues={formValues}
        onSubmit={values => handleSubmit(values)}>
        {({
          handleChange,
          handleBlur,
          handleSubmit,
          values,
          touched,
          errors,
          isValid,
        }) => (
          <ScrollView
            contentContainerStyle={Styles.container}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }>
            <View style={Styles.animationContainer}>
              <LottieView
                style={Styles.lottieStyle}
                source={require('../assets/images/login.json')}
                autoPlay
                loop
              />
            </View>
            <View style={Styles.content}>
              <Text style={Styles.loginheading}>Login to Continue ...</Text>
              <View style={Styles.inputContainer}>
                <TextInput
                  style={Styles.textInput}
                  placeholderTextColor={COLORS.white}
                  selectionColor={COLORS.white}
                  placeholder="Enter Phone Number"
                  name="phoneNumber"
                  onChangeText={handleChange('phoneNumber')}
                  onBlur={handleBlur('phoneNumber')}
                  value={values.phoneNumber}
                  keyboardType="phone-pad"
                />
                {errors.phoneNumber && touched.phoneNumber ? (
                  <Text style={Styles.errorText}>{errors.phoneNumber}</Text>
                ) : null}
              </View>
              <View style={Styles.inputContainer}>
                <TextInput
                  style={Styles.textInput}
                  placeholderTextColor={COLORS.white}
                  selectionColor={COLORS.white}
                  placeholder="Enter Password"
                  name="password"
                  onChangeText={handleChange('password')}
                  onBlur={handleBlur('password')}
                  value={values.password}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={Styles.iconContainer}
                  onPress={() => setShowPassword(!showPassword)}>
                  <Feather
                    name={showPassword ? 'eye' : 'eye-off'}
                    size={20}
                    color={COLORS.white}
                  />
                </TouchableOpacity>
                {errors.password && touched.password ? (
                  <Text style={Styles.errorText}>{errors.password}</Text>
                ) : null}
              </View>
              <View>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={Styles.register}>Don't have an account? Register.</Text>
                </TouchableOpacity>
              </View>
              <View style={Styles.buttonContainer}>
                <Button
                  disabled={!isValid}
                  onPress={handleSubmit}
                  style={Styles.btn}>
                  {loading ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Text style={Styles.btnText}>Login</Text>
                  )}
                </Button>
              </View>
            </View>
          </ScrollView>
        )}
      </Formik>
      <Toast />
    </>
  );
}

const Styles = StyleSheet.create({
  container: {
    height: hp('100%'),
    paddingHorizontal: 40,
    backgroundColor: COLORS.primary,
  },
  content: {
    height: hp('50%'),
  },
  loginheading: {
    fontFamily: FONTS.italic,
    fontSize: hp('2.4%'),
    textAlign: 'center',
    marginBottom: 50,
    color: COLORS.white,
    letterSpacing: 1,
  },
  animationContainer: {
    position: 'relative',
    width: wp('100%'),
    height: hp('40%'),
    alignSelf: 'center',
  },
  lottieStyle: {
    width: '100%',
    height: '100%',
  },
  inputContainer: {
    position: 'relative',
    marginVertical: 10,
  },
  textInput: {
    ...Platform.select({
      web: {
        WebkitBoxShadow: '0 0 0 1000px red inset',
        WebkitTextFillColor: COLORS.white,
        caretColor: COLORS.white,
      }
    }),
    borderBottomColor: COLORS.white,
    borderBottomWidth: 1,
    height: 40,
    color: COLORS.white,
    fontFamily: FONTS.regular,
    paddingRight: 40,
    backgroundColor: 'transparent',
  },
  iconContainer: {
    position: 'absolute',
    right: 10,
    top: 15,
  },
  buttonContainer: {
    marginTop: 30,
  },
  btn: {
    backgroundColor: COLORS.white,
  },
  btnText: {
    fontFamily: FONTS.regular,
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  errorText: {
    color: 'red',
  },
  register: {
    fontFamily: FONTS.regular,
    color: COLORS.white,
    textAlign: 'center',
    fontSize: 14,
  }
});