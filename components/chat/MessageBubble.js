import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
  Dimensions,
  Alert,
  Modal
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import moment from 'moment';
import DatabaseService from '../../services/DatabaseService';
import WebSocketService from '../../services/WebSocketService';

const { width } = Dimensions.get('window');
const MAX_BUBBLE_WIDTH = width * 0.75;

const MessageBubble = ({ 
  message, 
  currentUserId, 
  onReply, 
  onReact, 
  onLongPress,
  showAvatar = true 
}) => {
  const [reactions, setReactions] = useState([]);
  const [showReactions, setShowReactions] = useState(false);
  const [imageModalVisible, setImageModalVisible] = useState(false);

  const isOwnMessage = message.sender_id === currentUserId;
  const hasReactions = reactions.length > 0;
  const { colors, dark } = useTheme();

  useEffect(() => {
    loadReactions();
  }, [message.message_id]);

  const loadReactions = async () => {
    try {
      const messageReactions = await DatabaseService.getReactions(message.message_id);
      setReactions(messageReactions);
    } catch (error) {
      console.error('Error loading reactions:', error);
    }
  };

  const formatTime = (timestamp) => {
    return moment(timestamp).format('HH:mm');
  };

  const getStatusIcon = () => {
    if (!isOwnMessage) return null;

    switch (message.status) {
      case 'sending':
        return <Icon name="schedule" size={14} color="#8E8E93" />;
      case 'sent':
        return <Icon name="done" size={14} color="#8E8E93" />;
      case 'delivered':
        return <Icon name="done-all" size={14} color="#8E8E93" />;
      case 'read':
        return <Icon name="done-all" size={14} color="#007AFF" />;
      case 'failed':
        return <Icon name="error" size={14} color="#FF3B30" />;
      default:
        return null;
    }
  };

  const handleReaction = async (emoji) => {
    try {
      // Check if user already reacted with this emoji
      const existingReaction = reactions.find(
        r => r.user_id === currentUserId && r.emoji === emoji
      );

      if (existingReaction) {
        // Remove reaction
        await WebSocketService.removeReaction(message.message_id, emoji);
      } else {
        // Add reaction
        await WebSocketService.addReaction(message.message_id, emoji);
      }

      loadReactions();
      setShowReactions(false);
    } catch (error) {
      console.error('Error handling reaction:', error);
    }
  };

  const handleLongPress = () => {
    if (onLongPress) {
      onLongPress(message);
    } else {
      // Default long press behavior - show reaction options
      setShowReactions(true);
    }
  };

  const handleImagePress = () => {
    if (message.type === 'image') {
      setImageModalVisible(true);
    }
  };

  const renderMessageContent = () => {
    switch (message.type) {
      case 'text':
        return (
          <Text style={[
            styles.messageText,
            isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
          ]}>
            {message.content}
          </Text>
        );

      case 'image':
        return (
          <TouchableOpacity onPress={handleImagePress}>
            <Image
              source={{ uri: message.media_url }}
              style={styles.messageImage}
              resizeMode="cover"
            />
            {message.content && (
              <Text style={[
                styles.messageText,
                styles.imageCaption,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                {message.content}
              </Text>
            )}
          </TouchableOpacity>
        );

      case 'video':
        return (
          <View style={styles.mediaContainer}>
            <Image
              source={{ uri: message.media_thumbnail }}
              style={styles.messageImage}
              resizeMode="cover"
            />
            <View style={styles.playButton}>
              <Icon name="play-arrow" size={40} color="#fff" />
            </View>
            {message.content && (
              <Text style={[
                styles.messageText,
                styles.imageCaption,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                {message.content}
              </Text>
            )}
          </View>
        );

      case 'audio':
        return (
          <View style={styles.audioContainer}>
            <TouchableOpacity style={styles.audioPlayButton}>
              <Icon name="play-arrow" size={24} color={isOwnMessage ? '#fff' : '#007AFF'} />
            </TouchableOpacity>
            <View style={styles.audioWaveform}>
              <Text style={[
                styles.audioDuration,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                0:30
              </Text>
            </View>
          </View>
        );

      case 'document':
        return (
          <View style={styles.documentContainer}>
            <Icon name="description" size={32} color={isOwnMessage ? '#fff' : '#007AFF'} />
            <View style={styles.documentInfo}>
              <Text style={[
                styles.documentName,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                {message.content || 'Document'}
              </Text>
              <Text style={[
                styles.documentSize,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                PDF • 2.3 MB
              </Text>
            </View>
          </View>
        );

      case 'location':
        return (
          <View style={styles.locationContainer}>
            <Image
              source={{ uri: 'https://via.placeholder.com/200x100/007AFF/fff?text=Map' }}
              style={styles.locationMap}
              resizeMode="cover"
            />
            <Text style={[
              styles.locationText,
              isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
            ]}>
              📍 Location shared
            </Text>
          </View>
        );

      default:
        return (
          <Text style={[
            styles.messageText,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {message.content}
          </Text>
        );
    }
  };

  const renderReplyPreview = () => {
    if (!message.reply_to_message_id || !message.reply_content) return null;

    return (
      <View style={styles.replyContainer}>
        <View style={[
          styles.replyBar,
          { backgroundColor: isOwnMessage ? '#fff' : colors.primary }
        ]} />
        <View style={styles.replyContent}>
          <Text style={[
            styles.replyAuthor,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {message.reply_sender_id === currentUserId ? 'You' : 'Contact'}
          </Text>
          <Text style={[
            styles.replyText,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]} numberOfLines={1}>
            {message.reply_content}
          </Text>
        </View>
      </View>
    );
  };

  const renderReactions = () => {
    if (!hasReactions) return null;

    // Group reactions by emoji
    const groupedReactions = reactions.reduce((acc, reaction) => {
      if (!acc[reaction.emoji]) {
        acc[reaction.emoji] = [];
      }
      acc[reaction.emoji].push(reaction);
      return acc;
    }, {});

    return (
      <View style={[
        styles.reactionsContainer,
        isOwnMessage ? styles.ownReactions : styles.otherReactions
      ]}>
        {Object.entries(groupedReactions).map(([emoji, reactionList]) => (
          <TouchableOpacity
            key={emoji}
            style={styles.reactionBubble}
            onPress={() => handleReaction(emoji)}
          >
            <Text style={styles.reactionEmoji}>{emoji}</Text>
            <Text style={styles.reactionCount}>{reactionList.length}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderQuickReactions = () => {
    if (!showReactions) return null;

    const quickEmojis = ['❤️', '😂', '😮', '😢', '😡', '👍'];

    return (
      <Modal
        visible={showReactions}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowReactions(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowReactions(false)}>
          <View style={styles.reactionModalOverlay}>
            <View style={styles.reactionModal}>
              {quickEmojis.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={styles.quickReactionButton}
                  onPress={() => handleReaction(emoji)}
                >
                  <Text style={styles.quickReactionEmoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    );
  };

  const renderImageModal = () => (
    <Modal
      visible={imageModalVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setImageModalVisible(false)}
    >
      <TouchableWithoutFeedback onPress={() => setImageModalVisible(false)}>
        <View style={styles.imageModalOverlay}>
          <Image
            source={{ uri: message.media_url }}
            style={styles.fullScreenImage}
            resizeMode="contain"
          />
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  return (
    <View style={[
      styles.messageContainer,
      isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer
    ]}>
      {!isOwnMessage && showAvatar && (
        <Image
          source={{ uri: message.sender_avatar || 'https://via.placeholder.com/30' }}
          style={styles.senderAvatar}
        />
      )}

      <TouchableWithoutFeedback onLongPress={handleLongPress}>
        <View style={[
          styles.messageBubble,
          isOwnMessage 
            ? styles.ownMessageBubble 
            : (dark ? styles.otherMessageBubbleDark : styles.otherMessageBubble),
          hasReactions && styles.messageBubbleWithReactions
        ]}>
          {renderReplyPreview()}
          {renderMessageContent()}
          
          <View style={styles.messageFooter}>
            {message.is_edited && (
              <Text style={[
                styles.editedText,
                isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
              ]}>
                edited
              </Text>
            )}
            <Text style={[
              styles.timeText,
              isOwnMessage ? styles.ownMessageText : (dark ? styles.otherMessageTextDark : styles.otherMessageText)
            ]}>
              {formatTime(message.timestamp)}
            </Text>
            {getStatusIcon()}
          </View>
        </View>
      </TouchableWithoutFeedback>

      {renderReactions()}
      {renderQuickReactions()}
      {renderImageModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 2,
    paddingHorizontal: 16,
  },
  ownMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  senderAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  messageBubble: {
    maxWidth: MAX_BUBBLE_WIDTH,
    padding: 12,
    borderRadius: 18,
    marginBottom: 4,
  },
  ownMessageBubble: {
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 4,
  },
  otherMessageBubble: {
    backgroundColor: '#E5E5EA',
    borderBottomLeftRadius: 4,
  },
  otherMessageBubbleDark: {
    backgroundColor: '#1f2937',
    borderBottomLeftRadius: 4,
  },
  messageBubbleWithReactions: {
    marginBottom: 20,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  ownMessageText: {
    color: '#fff',
  },
  otherMessageText: {
    color: '#000',
  },
  otherMessageTextDark: {
    color: '#e5e7eb',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 4,
  },
  imageCaption: {
    marginTop: 4,
  },
  mediaContainer: {
    position: 'relative',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 150,
  },
  audioPlayButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  audioWaveform: {
    flex: 1,
    height: 20,
    justifyContent: 'center',
  },
  audioDuration: {
    fontSize: 14,
  },
  documentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 150,
  },
  documentInfo: {
    marginLeft: 12,
    flex: 1,
  },
  documentName: {
    fontSize: 16,
    fontWeight: '500',
  },
  documentSize: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  locationContainer: {
    width: 200,
  },
  locationMap: {
    width: 200,
    height: 100,
    borderRadius: 12,
    marginBottom: 4,
  },
  locationText: {
    fontSize: 14,
  },
  replyContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  replyBar: {
    width: 3,
    borderRadius: 1.5,
    marginRight: 8,
  },
  replyContent: {
    flex: 1,
  },
  replyAuthor: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
  },
  replyText: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 2,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  editedText: {
    fontSize: 12,
    opacity: 0.7,
    fontStyle: 'italic',
    marginRight: 4,
  },
  timeText: {
    fontSize: 12,
    opacity: 0.7,
    marginRight: 4,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: -16,
    marginBottom: 8,
  },
  ownReactions: {
    justifyContent: 'flex-end',
  },
  otherReactions: {
    justifyContent: 'flex-start',
    marginLeft: 38,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 4,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  reactionEmoji: {
    fontSize: 14,
    marginRight: 2,
  },
  reactionCount: {
    fontSize: 12,
    color: '#8E8E93',
  },
  reactionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reactionModal: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  quickReactionButton: {
    padding: 8,
  },
  quickReactionEmoji: {
    fontSize: 24,
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: width,
    height: width,
  },
});

export default React.memo(MessageBubble, (prev, next) => {
  // Re-render only if key props changed
  const a = prev.message;
  const b = next.message;
  return (
    a.message_id === b.message_id &&
    a.status === b.status &&
    a.content === b.content &&
    a.media_url === b.media_url &&
    a.reply_to_message_id === b.reply_to_message_id &&
    prev.currentUserId === next.currentUserId &&
    prev.showAvatar === next.showAvatar
  );
});
