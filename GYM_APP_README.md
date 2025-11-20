# Gym Workout Management Mobile Application

A comprehensive React Native mobile application for managing gym workouts, customer attendance, and financial tracking.

## 🎯 Features Overview

### 1. **Authentication & Access Control**
- Admin-only access with secure login
- Default credentials: `admin` / `admin123`
- Session management with persistent login
- Logout functionality

### 2. **Dashboard**
- Quick stats overview (customers, attendance, completion rates, revenue)
- Recent activity feed
- Quick action buttons
- Pull-to-refresh functionality

### 3. **Customer Management**
- Add/Edit/Delete customer profiles
- Customer information:
  - Name, contact, email
  - Profile photo (optional)
  - Membership type
  - Join date
  - Active/Inactive status
- Search and filter customers
- Customer details with monthly statistics
- Workout history per customer

### 4. **Monthly Calendar**
- Interactive calendar view
- Visual indicators:
  - ✅ **Green**: Completed workouts
  - ⏰ **Yellow**: Pending workouts
  - ❌ **Red**: Missed workouts
- Click any date to view/edit workouts
- Month navigation
- Today's date highlighted
- Day summary with workout and attendance counts

### 5. **Daily Workout Management**
- Select customer for the day
- Add/Edit/Delete exercises with:
  - Exercise name
  - Sets and reps
  - Duration and rest periods
  - Notes/instructions
- Track exercise status (Pending/Completed/Skipped)
- Mark attendance (Present/Late/Absent)
- Record late arrival times
- Add fines for late arrivals
- Daily notes and observations
- Auto-calculate completion percentage

### 6. **Advanced Interval Timer**
- Customizable work duration (seconds)
- Customizable rest duration (seconds)
- Set number of repetitions
- Visual countdown display
- Progress indicator (current set of total)
- Timer controls:
  - Start/Pause/Resume
  - Skip to next set
  - Reset timer
- Vibration support
- Warning beep 3 seconds before interval ends
- Phase indicators (WORK/REST)
- Total time calculation
- Background timer support

### 7. **Comprehensive Reporting**

#### Exercise Report
- Total workouts scheduled vs completed
- Completion rate percentage
- Top 10 exercises by frequency
- Exercise-wise breakdown (completed/skipped)
- Customer performance rankings

#### Attendance Report
- Total present/late/absent counts
- Attendance rate percentage
- Customer-wise attendance breakdown
- Visual stats with icons

#### Financial Report
- Total fines collected
- Paid vs unpaid fines
- Collection rate percentage
- Customer-wise fine breakdown
- Fine count per customer

### 8. **Theme System**
- **Light Mode**: Clean, professional design
- **Dark Mode**: Easy on eyes, deep blacks
- Smooth transition animations
- Persistent theme preference
- Toggle from Settings screen

### 9. **Settings & Data Management**
- Admin profile display
- Theme toggle (Light/Dark)
- **Backup Data**: Export all data to JSON file
- **Restore Data**: Import from backup file
- **Reset All Data**: Clear all data (with confirmation)
- Change password (placeholder)
- Logout functionality
- App version display
- Help & Support info

### 10. **Bottom Navigation**
- 🏠 **Home**: Dashboard
- 📅 **Calendar**: Monthly workout calendar
- 👥 **Customers**: Customer management
- ⏱️ **Timer**: Interval timer
- 📊 **Reports**: Analytics and reports

## 📁 Project Structure

```
workout_app/
├── App.js                          # Main app entry with navigation
├── services/
│   └── StorageService.js          # Comprehensive storage utility
├── screens/
│   ├── AdminLoginScreen.js        # Admin authentication
│   ├── DashboardScreen.js         # Main dashboard
│   ├── DashboardWithNav.js        # Dashboard with bottom nav
│   ├── CalendarScreen.js          # Monthly calendar
│   ├── CalendarWithNav.js         # Calendar with bottom nav
│   ├── CustomersScreen.js         # Customer list
│   ├── CustomersWithNav.js        # Customers with bottom nav
│   ├── AddEditCustomerScreen.js   # Add/Edit customer form
│   ├── CustomerDetailsScreen.js   # Customer profile details
│   ├── DayWorkoutScreen.js        # Daily workout management
│   ├── TimerScreen.js             # Interval timer
│   ├── TimerWithNav.js            # Timer with bottom nav
│   ├── ReportsScreen.js           # Comprehensive reports
│   ├── ReportsWithNav.js          # Reports with bottom nav
│   └── SettingsScreen.js          # App settings
├── components/
│   ├── BottomNavigation.js        # Bottom navigation bar
│   └── ScreenWithNav.js           # Screen wrapper with nav
└── constants/
    ├── theme.js                    # Theme colors and fonts
    └── index.js                    # Constants export
```

## 🗄️ Data Storage Architecture

### Storage Keys Structure

```javascript
// Admin & App Settings
'admin:credentials'                 // Admin login credentials
'admin:session'                     // Current session info
'app:theme'                         // Theme preference (light/dark)
'app:initialized'                   // First-time setup flag
'app:version'                       // App version

// Customers
'customers:index'                   // Array of customer IDs
'customer:{id}'                     // Individual customer data

// Workouts
'workout:{customerId}:{date}'       // Daily workout plan

// Attendance
'attendance:{customerId}:{date}'    // Attendance record

// Fines
'fine:{customerId}:{date}'          // Fine record

// Exercise Library
'exercises:library'                 // Exercise templates

// Timer
'timer:settings'                    // Timer configuration

// Templates
'template:{id}'                     // Workout templates

// Aggregates (for faster reports)
'aggregate:{customerId}:{yearMonth}' // Monthly statistics
```

### Storage Service Methods

#### Admin & App
- `initializeApp()` - First-time setup
- `getAdminCredentials()` / `updateAdminCredentials()`
- `getAdminSession()` / `setAdminSession()`
- `getTheme()` / `setTheme()`

#### Customer Management
- `getAllCustomers()` - Get all customers
- `getCustomer(customerId)` - Get single customer
- `saveCustomer(customer)` - Create/update customer
- `deleteCustomer(customerId)` - Delete customer and related data

#### Workout Management
- `getWorkout(customerId, date)` - Get workout for date
- `saveWorkout(customerId, date, workoutData)` - Save workout
- `getWorkoutsInRange(customerId, startDate, endDate)` - Get workouts in range
- `deleteWorkout(customerId, date)` - Delete workout

#### Attendance Management
- `getAttendance(customerId, date)` - Get attendance record
- `saveAttendance(customerId, date, attendanceData)` - Save attendance
- `getAttendanceInRange(customerId, startDate, endDate)` - Get attendance range

#### Fine Management
- `getFine(customerId, date)` - Get fine record
- `saveFine(customerId, date, fineData)` - Save fine
- `getCustomerFines(customerId)` - Get all fines for customer

#### Exercise Library
- `getExerciseLibrary()` - Get all exercises
- `saveExerciseLibrary(exercises)` - Save exercise library
- `addExerciseToLibrary(exercise)` - Add single exercise

#### Timer Settings
- `getTimerSettings()` - Get timer configuration
- `saveTimerSettings(settings)` - Save timer configuration

#### Backup & Restore
- `exportAllData()` - Export all data as JSON
- `importData(backupData)` - Import data from backup
- `clearAllData()` - Reset app (clear all data)

#### Analytics
- `getMonthlyAggregate(customerId, yearMonth)` - Get monthly stats
- `calculateMonthlyAggregate(customerId, yearMonth)` - Calculate and save stats

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- React Native development environment
- Android Studio / Xcode

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Install iOS dependencies** (Mac only)
```bash
cd ios && pod install && cd ..
```

3. **Run the app**

For Android:
```bash
npm run android
```

For iOS:
```bash
npm run ios
```

### Default Login Credentials
- **Username**: `admin`
- **Password**: `admin123`

## 📱 Key Dependencies

```json
{
  "@react-native-async-storage/async-storage": "^1.23.1",
  "@react-navigation/native": "^6.1.17",
  "@react-navigation/native-stack": "^6.9.26",
  "react-native-vector-icons": "^10.1.0",
  "react-native-toast-message": "^2.2.0",
  "react-native-image-picker": "^7.1.2",
  "react-native-document-picker": "^9.2.0",
  "react-native-fs": "^2.20.0",
  "moment": "^2.30.1"
}
```

## 🎨 UI/UX Features

- **Responsive Design**: Works on all mobile screen sizes
- **Pull-to-Refresh**: Reload data on list views
- **Loading States**: Skeleton loaders and spinners
- **Error Handling**: User-friendly error messages
- **Toast Notifications**: Success/error feedback
- **Confirmation Dialogs**: For destructive actions
- **Form Validation**: With helpful error messages
- **Smooth Animations**: CSS transitions between screens
- **Icon System**: Material Community Icons throughout

## 🔒 Security Features

- Admin-only access control
- Session management
- Secure credential storage
- Logout functionality
- Data validation before storage

## 📊 Data Flow

1. **User Authentication** → Admin Login → Session Created
2. **Dashboard** → Load stats from storage → Display overview
3. **Customer Management** → CRUD operations → Update storage
4. **Calendar View** → Load workouts/attendance → Display indicators
5. **Daily Workout** → Add exercises → Mark attendance → Record fines
6. **Reports** → Aggregate data → Calculate statistics → Display charts
7. **Backup/Restore** → Export/Import JSON → Manage data

## 🛠️ Error Handling

All storage operations are wrapped in try-catch blocks:

```javascript
try {
  const result = await StorageService.saveCustomer(customer);
  if (result.success) {
    // Show success toast
  } else {
    // Show error toast with result.error
  }
} catch (error) {
  console.error('Error:', error);
  // Show generic error toast
}
```

## 📈 Performance Optimization

- **Progressive Loading**: Load data as needed
- **Caching**: Frequently accessed data cached in state
- **React.memo**: Expensive components memoized
- **Debouncing**: Real-time inputs debounced
- **Batch Operations**: Multiple storage calls batched
- **Virtual Scrolling**: For large lists (if needed)

## 🔄 Future Enhancements

- [ ] Custom sound selection for timer
- [ ] Export reports as PDF/CSV
- [ ] Workout templates/presets
- [ ] Exercise library with images
- [ ] Push notifications for workouts
- [ ] Multi-admin support
- [ ] Cloud backup sync
- [ ] Charts and graphs in reports
- [ ] Customer progress photos
- [ ] Workout video tutorials

## 📝 Notes

- All data is stored locally using AsyncStorage
- No internet connection required (offline-first)
- Data persists across app restarts
- Backup files can be shared via any sharing method
- Theme preference is saved and persists

## 🐛 Troubleshooting

### App won't start
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Clear Metro cache: `npm start -- --reset-cache`

### Data not persisting
- Check AsyncStorage permissions
- Verify storage operations are awaited
- Check console for error messages

### Theme not changing
- Ensure theme is saved to storage
- Check if theme state is properly updated
- Restart app if needed

## 📄 License

This project is for educational and commercial use.

## 👨‍💻 Developer

Created with ❤️ for gym management and fitness tracking.

---

**Version**: 1.0.0  
**Last Updated**: 2025-01-27
