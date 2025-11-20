import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import React, { useState } from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { BASE_URL } from '../env';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Register({ navigation }) {
    const [username, setUsername] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleRegister = async () => {
        setShowErrors(true); 
        if (!username.trim() || !phoneNumber.trim() || !password.trim() || !confirmPassword.trim()) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        if (!/^\d{10}$/.test(phoneNumber)) {
            Alert.alert('Error', 'Please enter a valid 10-digit phone number');
            return;
        }

        if (password.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters long');
            return;
        }

        if (password !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }

        setIsLoading(true);

        try {
            const formData = {
                username: username,
                phoneNumber: phoneNumber,
                password: password
            };
            console.log('Form Data:', formData); // Log the form data

            

            const response = await axios.post(`${BASE_URL}/api/create/user`, formData);

            console.log('Registration successful:', response.data);
            Alert.alert('Success', 'Registration successful!');

            // await AsyncStorage.setItem('privateKey', response.data.privateKey);

            navigation.navigate('OTPVerification', {
                phoneNumber,
                defaultOtp: '1234',
                onSuccess: () => navigation.navigate('RoleChoose', { 
                    userId: response.data.user.id ,
                    // privateKey: response.data.privateKey
                }),
            });

            

        } catch (error) {
            console.error('Registration error:', error);
            let errorMessage = 'Registration failed. Please try again.';

            if (error.response) {

                errorMessage = error.response.data.message || errorMessage;
            } else if (error.request) {
                errorMessage = 'No response from server. Please check your connection.';
            }

            Alert.alert('Error', errorMessage);
        } finally {
            setIsLoading(false);
        }
    };


    return (
        <View style={styles.container}>
            <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
            >
                <Icon name="arrow-back" size={24} color="#007bff" />
            </TouchableOpacity>
            <View style={styles.content}>
                <Text style={styles.title}>Register</Text>
                <View style={{ width: '100%', marginBottom: 20 }}>
                    <TextInput
                        style={styles.input}
                        placeholder="Username"
                        // placeholderTextColor="#888"
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                    />
                    {showErrors && !username.trim() ? (
                        <Text style={styles.errorText}>Username is required</Text>
                    ) : null}
                </View>
                <View style={{ width: '100%', marginBottom: 20 }}>
                    <TextInput
                        style={styles.input}
                        placeholder="Phone Number"
                        placeholderTextColor="#888"
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        keyboardType="phone-pad"
                        maxLength={10}
                    />
                    {showErrors && !/^\d{10}$/.test(phoneNumber) && phoneNumber.trim() ? (
                        <Text style={styles.errorText}>Enter a valid 10-digit phone number</Text>
                    ) : null}
                </View>

                <View style={{ width: '100%', marginBottom: 20 }}>
                    <View style={styles.passwordContainer}>
                        <TextInput
                            style={styles.passwordInput}
                            placeholder="Password"
                            placeholderTextColor="#888"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowPassword(!showPassword)}
                        >
                            <Icon 
                                name={showPassword ? "eye-off" : "eye"} 
                                size={20} 
                                color="#888" 
                            />
                        </TouchableOpacity>
                    </View>
                    {showErrors && password.length > 0 && password.length < 6 ? (
                        <Text style={styles.errorText}>Password must be at least 6 characters</Text>
                    ) : null}
                </View>

                <View style={{ width: '100%', marginBottom: 20 }}>
                    <View style={styles.passwordContainer}>
                        <TextInput
                            style={styles.passwordInput}
                            placeholder="Confirm Password"
                            placeholderTextColor="#888"
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry={!showConfirmPassword}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity
                            style={styles.eyeIcon}
                            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                            <Icon 
                                name={showConfirmPassword ? "eye-off" : "eye"} 
                                size={20} 
                                color="#888" 
                            />
                        </TouchableOpacity>
                    </View>
                    {showErrors && confirmPassword.length > 0 && password !== confirmPassword ? (
                        <Text style={styles.errorText}>Passwords do not match</Text>
                    ) : null}
                </View>

                <TouchableOpacity style={styles.button} onPress={handleRegister}>
                    <Text style={styles.buttonText}>
                        {isLoading ? 'Processing...' : 'Submit'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    backButton: {
        position: 'absolute',
        top: 40,
        left: 20,
        zIndex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
    },
    input: {
        width: '100%',
        height: 50,
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        // color: '#000',
        fontSize: 16,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        height: 50,
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
    },
    passwordInput: {
        flex: 1,
        fontSize: 16,
        // color: '#000',
    },
    eyeIcon: {
        padding: 5,
    },
    errorText: {
        color: 'red',
        // marginBottom: 5,
    },
    button: {
        backgroundColor: '#007bff',
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
        width: '100%',
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});