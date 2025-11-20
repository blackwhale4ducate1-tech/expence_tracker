import PushNotification from 'react-native-push-notification';
import { Platform } from 'react-native';

class NotificationService {
  constructor() {
    this.configure();
  }

  configure() {
    PushNotification.configure({
      // Called when Token is generated (iOS and Android)
      onRegister: function (token) {
        console.log('TOKEN:', token);
      },

      // Called when a remote is received or opened, or local notification is opened
      onNotification: function (notification) {
        console.log('NOTIFICATION:', notification);
        
        // Process the notification here
        if (notification.userInteraction) {
          // User tapped on the notification
          console.log('User tapped notification');
        }
      },

      // Should the initial notification be popped automatically
      popInitialNotification: true,

      // Permissions
      requestPermissions: Platform.OS === 'ios',
    });

    // Create default channel for Android
    if (Platform.OS === 'android') {
      PushNotification.createChannel(
        {
          channelId: 'task-reminders',
          channelName: 'Task Reminders',
          channelDescription: 'Notifications for task reminders',
          playSound: true,
          soundName: 'default',
          importance: 4,
          vibrate: true,
        },
        (created) => console.log(`Channel created: ${created}`)
      );
    }
  }

  // Schedule a local notification
  scheduleNotification(options) {
    const { title, body, date, repeatType = 'none', taskId } = options;
    
    const notificationId = Math.floor(Math.random() * 1000000);
    
    const notificationOptions = {
      id: notificationId,
      title: title || 'Task Reminder',
      message: body || 'You have a task reminder',
      date: new Date(date),
      allowWhileIdle: true,
      channelId: 'task-reminders',
      userInfo: {
        taskId: taskId,
        type: 'task-reminder'
      },
    };

    // Handle repeat types
    switch (repeatType) {
      case 'daily':
        notificationOptions.repeatType = 'day';
        break;
      case 'weekly':
        notificationOptions.repeatType = 'week';
        break;
      case 'monthly':
        // For monthly, we'll need to handle this differently as react-native-push-notification doesn't support monthly
        // We'll schedule the next occurrence manually
        break;
      default:
        // No repeat
        break;
    }

    PushNotification.localNotificationSchedule(notificationOptions);
    
    console.log('Notification scheduled:', notificationOptions);
    return notificationId;
  }

  // Cancel a scheduled notification
  cancelNotification(notificationId) {
    if (notificationId) {
      PushNotification.cancelLocalNotifications({ id: notificationId.toString() });
      console.log('Notification cancelled:', notificationId);
    }
  }

  // Cancel all notifications
  cancelAllNotifications() {
    PushNotification.cancelAllLocalNotifications();
    console.log('All notifications cancelled');
  }

  // Show immediate notification
  showNotification(options) {
    const { title, body, taskId } = options;
    
    PushNotification.localNotification({
      title: title || 'Task Reminder',
      message: body || 'You have a task reminder',
      channelId: 'task-reminders',
      userInfo: {
        taskId: taskId,
        type: 'task-reminder'
      },
    });
  }

  // Request permissions (mainly for iOS)
  async requestPermissions() {
    return new Promise((resolve) => {
      PushNotification.requestPermissions().then(resolve);
    });
  }

  // Check if notifications are enabled
  checkPermissions(callback) {
    PushNotification.checkPermissions(callback);
  }

  // Get scheduled notifications (for debugging)
  getScheduledNotifications(callback) {
    PushNotification.getScheduledLocalNotifications(callback);
  }
}

// Export singleton instance
const notificationService = new NotificationService();

// Export individual functions for easier importing
export const scheduleNotification = (options) => notificationService.scheduleNotification(options);
export const cancelNotification = (notificationId) => notificationService.cancelNotification(notificationId);
export const cancelAllNotifications = () => notificationService.cancelAllNotifications();
export const showNotification = (options) => notificationService.showNotification(options);
export const requestPermissions = () => notificationService.requestPermissions();
export const checkPermissions = (callback) => notificationService.checkPermissions(callback);
export const getScheduledNotifications = (callback) => notificationService.getScheduledNotifications(callback);

export default notificationService;
