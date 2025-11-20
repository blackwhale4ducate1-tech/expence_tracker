# Gym Workout App - Setup Guide

## 🚀 Quick Start

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Link Native Dependencies (if needed)

For iOS (Mac only):
```bash
cd ios
pod install
cd ..
```

### Step 3: Run the Application

**For Android:**
```bash
npm run android
```

**For iOS:**
```bash
npm run ios
```

### Step 4: Login

Use the default admin credentials:
- **Username**: `admin`
- **Password**: `admin123`

## 📋 Prerequisites

- Node.js >= 18
- React Native CLI
- Android Studio (for Android development)
- Xcode (for iOS development, Mac only)
- Java JDK 11 or higher
- CocoaPods (for iOS, Mac only)

## 🔧 Configuration

### Android Setup

1. Ensure Android SDK is installed
2. Set ANDROID_HOME environment variable
3. Accept all Android SDK licenses:
```bash
cd $ANDROID_HOME/tools/bin
./sdkmanager --licenses
```

### iOS Setup (Mac only)

1. Install Xcode from App Store
2. Install CocoaPods:
```bash
sudo gem install cocoapods
```
3. Install pods:
```bash
cd ios && pod install
```

## 📱 Features Available

✅ Admin Authentication  
✅ Dashboard with Quick Stats  
✅ Customer Management (Add/Edit/Delete)  
✅ Monthly Calendar with Workout Indicators  
✅ Daily Workout Entry & Tracking  
✅ Attendance Management  
✅ Fine Recording  
✅ Advanced Interval Timer  
✅ Comprehensive Reports (Exercise, Attendance, Financial)  
✅ Theme Toggle (Light/Dark Mode)  
✅ Backup & Restore Data  
✅ Bottom Navigation  

## 🗂️ File Structure

```
workout_app/
├── App.js                      # Main navigation
├── services/
│   └── StorageService.js      # Data persistence layer
├── screens/                    # All app screens
├── components/                 # Reusable components
└── constants/                  # Theme & constants
```

## 🔍 Testing the App

### 1. Login
- Open the app
- Use credentials: `admin` / `admin123`
- Should navigate to Dashboard

### 2. Add a Customer
- Tap "Customers" in bottom nav
- Tap "+" button
- Fill in customer details
- Save

### 3. Create a Workout
- Tap "Calendar" in bottom nav
- Select today's date
- Choose a customer
- Add exercises
- Mark attendance
- Save

### 4. Use Timer
- Tap "Timer" in bottom nav
- Configure work/rest durations
- Set number of sets
- Start timer

### 5. View Reports
- Tap "Reports" in bottom nav
- Switch between Exercise/Attendance/Financial tabs
- Navigate months

## 🐛 Common Issues & Solutions

### Issue: Metro bundler not starting
**Solution:**
```bash
npm start -- --reset-cache
```

### Issue: Build fails on Android
**Solution:**
```bash
cd android
./gradlew clean
cd ..
npm run android
```

### Issue: Pods installation fails (iOS)
**Solution:**
```bash
cd ios
pod deintegrate
pod install
cd ..
```

### Issue: App crashes on launch
**Solution:**
1. Clear app data
2. Uninstall and reinstall
3. Check console logs for errors

### Issue: Data not persisting
**Solution:**
- Check AsyncStorage permissions
- Verify storage operations in console
- Try backup and restore

## 📊 Data Storage

All data is stored locally using AsyncStorage:
- No internet required
- Data persists across app restarts
- Can be backed up and restored

## 🎨 Customization

### Change Theme Colors

Edit `constants/theme.js`:
```javascript
export const COLORS = {
  primary: "#2b70f2",  // Change primary color
  secondary: "#eeeef8",
  // ... other colors
};
```

### Modify Default Credentials

Edit `services/StorageService.js` in `initializeApp()` method:
```javascript
const defaultAdmin = {
  username: 'your_username',
  passwordHash: 'your_password',
  // ...
};
```

## 📝 Development Tips

1. **Hot Reload**: Shake device or press `Cmd+D` (iOS) / `Cmd+M` (Android) for dev menu
2. **Debug**: Use React Native Debugger or Chrome DevTools
3. **Logs**: Check console for storage operations and errors
4. **State**: Use React DevTools to inspect component state

## 🔄 Updating the App

```bash
# Pull latest changes
git pull

# Install new dependencies
npm install

# For iOS, update pods
cd ios && pod install && cd ..

# Run the app
npm run android  # or npm run ios
```

## 📦 Building for Production

### Android APK
```bash
cd android
./gradlew assembleRelease
```
APK location: `android/app/build/outputs/apk/release/app-release.apk`

### iOS Archive
1. Open `ios/workout_app.xcworkspace` in Xcode
2. Select "Any iOS Device"
3. Product → Archive
4. Follow App Store submission process

## 🆘 Support

For issues or questions:
1. Check console logs
2. Review error messages in Toast notifications
3. Verify data in AsyncStorage
4. Check the comprehensive README.md

## ✅ Checklist Before Running

- [ ] Node.js installed (v18+)
- [ ] Dependencies installed (`npm install`)
- [ ] Android Studio / Xcode configured
- [ ] Emulator/Simulator running or device connected
- [ ] Metro bundler started
- [ ] No port conflicts (8081)

## 🎉 You're Ready!

The app should now be running. Login with `admin` / `admin123` and explore all features!

---

**Need Help?** Check the main README.md for detailed feature documentation.
