import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  ActivityIndicator, 
  Alert,
  Platform,
  Animated,
  Easing
} from 'react-native';
import { Audio } from 'expo-av';
import { IconSymbol } from './ui/icon-symbol';
import { AppColors, BorderRadius, Spacing, Typography, Shadows } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '@/lib/api-client';

interface VoiceAgentModalProps {
  visible: boolean;
  onClose: () => void;
  onEntitiesExtracted?: (entities: { source?: string; destination?: string }) => void;
}

interface Bus {
  bus_id: string;
  route_id: string;
  route_name: string;
  current_stop?: string;
  next_stop?: string;
  eta_minutes?: number;
  load_category?: string;
  passenger_load_pct?: number;
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  buses?: Bus[];  // For showing bus selection cards
  entities?: { source?: string; destination?: string };
}

export function VoiceAgentModal({ visible, onClose, onEntitiesExtracted }: VoiceAgentModalProps) {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: "Sat Sri Akal! I'm your travel assistant. \nHow can I help you today? \n(You can speak in Punjabi, Hindi, or English)",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const router = useRouter();
  const { t } = useTranslation();
  
  // Track collected entities across conversation turns
  const [collectedEntities, setCollectedEntities] = useState<{
    source?: string;
    destination?: string;
    date?: string;
    passenger_count?: number;
  }>({});
  
  // Track pending booking - when user clicked Book but we need more info
  const [pendingBooking, setPendingBooking] = useState<{
    busId: string;
    routeId: string;
    routeName: string;
    source: string;
    destination: string;
  } | null>(null);
  
  // Animation for recording pulse
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Start/stop pulse animation based on recording state
  useEffect(() => {
    if (isRecording) {
      // Start pulsing animation
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();

      // Ripple animation
      const ripple = Animated.loop(
        Animated.sequence([
          Animated.timing(rippleAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(rippleAnim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
      ripple.start();

      return () => {
        pulse.stop();
        ripple.stop();
        pulseAnim.setValue(1);
        rippleAnim.setValue(0);
      };
    }
  }, [isRecording, pulseAnim, rippleAnim]);

  async function startRecording() {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status === 'granted') {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording } = await Audio.Recording.createAsync(
           Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(recording);
        setIsRecording(true);
      } else {
        Alert.alert("Permission denied", "We need microphone permission to hear you.");
      }
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  }

  async function stopRecording() {
    if (!recording) return;

    console.log('Stopping recording..');
    setRecording(null);
    setIsRecording(false);
    
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    
    if (!uri) {
        console.error("No recording URI");
        return;
    }

    console.log("Recording stopped and stored at", uri);
    
    // Show temporary "Recording..." message
    const audioMsgId = Date.now().toString();
    setIsLoading(true);

    try {
        const formData = new FormData();
        formData.append('file', {
            uri: uri,
            type: 'audio/m4a',
            name: 'voice_command.m4a',
        } as any);
        
        // Send conversation context so AI remembers what's already collected
        formData.append('conversationContext', JSON.stringify(collectedEntities));

        const response = await fetch(`${API_BASE_URL}/app/v1/agent/query`, {
            method: 'POST',
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            body: formData,
        });

        const data = await response.json();
        
        // Debug: Log what the backend returned
        console.log('[VoiceAgent] Backend response:', JSON.stringify(data, null, 2));
        
        // Show user's transcript (what they said)
        const transcriptText = data.transcript || "🎤 Audio message";
        const userMsg: Message = {
            id: audioMsgId,
            text: transcriptText,
            sender: 'user',
            timestamp: new Date()
        };
        setMessages(prev => [...prev, userMsg]);
        
        // Show bot's response (include buses if available)
        const botMsg: Message = {
            id: (Date.now() + 1).toString(),
            text: data.message || "I didn't quite catch that.",
            sender: 'bot',
            timestamp: new Date(),
            buses: data.buses || undefined,
            entities: data.entities || undefined
        };
        setMessages(prev => [...prev, botMsg]);
        
        // Accumulate entities from this response into our collected state
        // This ensures the next request has all entities gathered so far
        if (data.entities) {
            setCollectedEntities(prev => ({
                ...prev,
                ...(data.entities.source && { source: data.entities.source }),
                ...(data.entities.destination && { destination: data.entities.destination }),
                ...(data.entities.date && { date: data.entities.date }),
                ...(data.entities.passenger_count && { passenger_count: data.entities.passenger_count }),
            }));
        }

        // If we have buses to show, DON'T auto-close - let user select
        if (data.buses && data.buses.length > 0) {
            // User will select from bus cards - no auto navigation
            return;
        }

        // IMPORTANT: Don't auto-close when just source/destination are found!
        // Let the conversation continue to collect date, seats, etc.
        // Only navigate when can_proceed is TRUE (all required info collected)
        
        // Handle book_ticket action - ONLY when ALL details are collected
        if (data.can_proceed && data.mcp_action === 'book_ticket') {
            onClose();
            router.push({
                pathname: '/book-ticket',
                params: {
                    source: data.entities?.source,
                    destination: data.entities?.destination,
                    date: data.entities?.date,
                    passengers: data.entities?.passenger_count?.toString() || '1'
                }
            });
        }

    } catch (error) {
        console.error("Audio Upload Error:", error);
        const errMsg: Message = {
            id: (Date.now() + 1).toString(),
            text: "Sorry, I'm having trouble connecting to the server. Check your network or IP.",
            sender: 'bot',
            timestamp: new Date()
        };
        setMessages(prev => [...prev, errMsg]);
        Alert.alert("Connection Error", `Could not connect to ${API_BASE_URL}. Ensure your backend is running and IP is correct.`);
    } finally {
        setIsLoading(false);
    }
  }

  async function toggleRecording() {
    if (isRecording) {
        await stopRecording();
    } else {
        await startRecording();
    }
}

  // Handle when user clicks "Book Ticket" on a bus card
  const handleBookBusClick = (bus: Bus, source: string, destination: string) => {
    // Store the selected bus info
    setPendingBooking({
      busId: bus.bus_id,
      routeId: bus.route_id,
      routeName: bus.route_name || `${source} - ${destination}`,
      source,
      destination
    });
    
    // Add a bot message asking for date and seats
    const askMsg: Message = {
      id: Date.now().toString(),
      text: `Great choice! You selected Bus ${bus.bus_id} from ${source} to ${destination}.\n\nPlease tell me:\n📅 What date do you want to travel?\n👥 How many passengers?`,
      sender: 'bot',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, askMsg]);
  };

  // Auto-navigate when we have pendingBooking AND date/passenger_count
  useEffect(() => {
    if (pendingBooking && collectedEntities.date && collectedEntities.passenger_count) {
      // We have all the info we need - navigate to booking page!
      onClose();
      router.push({
        pathname: '/book-ticket',
        params: {
          busId: pendingBooking.busId,
          routeId: pendingBooking.routeId,
          routeName: pendingBooking.routeName,
          source: pendingBooking.source,
          destination: pendingBooking.destination,
          date: collectedEntities.date,
          numSeats: collectedEntities.passenger_count.toString()
        }
      });
      
      // Reset for next time
      setPendingBooking(null);
      setCollectedEntities({});
    }
  }, [pendingBooking, collectedEntities, onClose, router]);

  const handleSend = async (text: string = inputText) => {
    if (!text.trim()) return;

    const newMsg: Message = {
        id: Date.now().toString(),
        text: text,
        sender: 'user',
        timestamp: new Date()
    };
    
    setMessages(prev => [...prev, newMsg]);
    setInputText('');
    setIsLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/app/v1/agent/query`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ query: text })
        });

        const data = await response.json();
        
        const botMsg: Message = {
            id: (Date.now() + 1).toString(),
            text: data.message || "I didn't quite catch that.",
            sender: 'bot',
            timestamp: new Date()
        };
        setMessages(prev => [...prev, botMsg]);

        if (data.mcp_action === 'book_ticket' && data.result?.success) {
            onClose();
            router.push({
                pathname: '/book-ticket',
                params: {
                    source: data.entities?.source,
                    destination: data.entities?.destination,
                    date: data.entities?.date
                }
            });
        }

    } catch (error) {
        console.error(error);
        const errMsg: Message = {
            id: (Date.now() + 1).toString(),
            text: "Sorry, I can't reach the server.",
            sender: 'bot',
            timestamp: new Date()
        };
        setMessages(prev => [...prev, errMsg]);
        Alert.alert("Connection Error", `Could not connect to ${API_BASE_URL}. Ensure your backend is running and IP is correct.`);
    } finally {
        setIsLoading(false);
    }
  };


  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.centeredView}>
        <View style={styles.modalView}>
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>NextStop Assistant</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <IconSymbol name="chevron.right" size={24} color={AppColors.textSecondary} /> 
            </TouchableOpacity>
          </View>

          {/* Chat Area */}
          <ScrollView 
            ref={scrollViewRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
          >
            {messages.map(msg => (
                <View key={msg.id}>
                    <View style={[
                        styles.messageBubble,
                        msg.sender === 'user' ? styles.userBubble : styles.botBubble
                    ]}>
                        <Text style={[
                            styles.messageText,
                            msg.sender === 'user' ? styles.userText : styles.botText
                        ]}>{msg.text}</Text>
                    </View>
                    
                    {/* Render bus cards if available */}
                    {msg.buses && msg.buses.length > 0 && (
                        <View style={styles.busCardsContainer}>
                            {msg.buses.map((bus) => (
                                <View key={bus.bus_id} style={styles.busCard}>
                                    <View style={styles.busCardHeader}>
                                        <View style={styles.busIdBadge}>
                                            <Text style={styles.busIdText}>{bus.bus_id}</Text>
                                        </View>
                                        <Text style={styles.routeName}>{bus.route_name}</Text>
                                    </View>
                                    <View style={styles.busCardInfo}>
                                        {bus.current_stop && (
                                            <Text style={styles.busInfoText}>📍 {bus.current_stop}</Text>
                                        )}
                                        {bus.eta_minutes && (
                                            <Text style={styles.busInfoText}>⏱️ ETA: {bus.eta_minutes} min</Text>
                                        )}
                                        {bus.load_category && (
                                            <Text style={styles.busInfoText}>👥 {bus.load_category}</Text>
                                        )}
                                    </View>
                                    <View style={styles.busCardActions}>
                                        <TouchableOpacity 
                                            style={styles.viewDetailsBtn}
                                            onPress={() => {
                                                onClose();
                                                router.push({
                                                    pathname: '/bus-tracking',
                                                    params: { busId: bus.bus_id }
                                                });
                                            }}
                                        >
                                            <Text style={styles.viewDetailsBtnText}>{t('home.bus_card.view_details')}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity 
                                            style={styles.bookTicketBtn}
                                            onPress={() => {
                                                handleBookBusClick(
                                                    bus, 
                                                    msg.entities?.source || '', 
                                                    msg.entities?.destination || ''
                                                );
                                            }}
                                        >
                                            <Text style={styles.bookTicketBtnText}>{t('home.bus_card.book_ticket')}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </View>
            ))}
            {isLoading && (
                 <View style={styles.loadingBubble}>
                     <ActivityIndicator size="small" color={AppColors.primary} />
                 </View>
            )}
          </ScrollView>

          {/* Input Area */}
          <View style={styles.inputArea}>
             <TextInput 
                style={styles.input}
                placeholder="Type or speak..."
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSend()}
             />
             
             {inputText.length > 0 ? (
                 <TouchableOpacity style={styles.sendButton} onPress={() => handleSend()}>
                    <IconSymbol name="paperplane.fill" size={20} color="white" />
                 </TouchableOpacity>
             ) : (
                <View style={styles.micButtonContainer}>
                    {/* Ripple rings when recording */}
                    {isRecording && (
                        <>
                            <Animated.View 
                                style={[
                                    styles.rippleRing,
                                    {
                                        transform: [{ scale: rippleAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [1, 2]
                                        })}],
                                        opacity: rippleAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.6, 0]
                                        })
                                    }
                                ]}
                            />
                            <Animated.View 
                                style={[
                                    styles.rippleRing,
                                    styles.rippleRingSecond,
                                    {
                                        transform: [{ scale: rippleAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [1, 1.6]
                                        })}],
                                        opacity: rippleAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.4, 0]
                                        })
                                    }
                                ]}
                            />
                        </>
                    )}
                    
                    {/* Main mic button with pulse animation */}
                    <TouchableOpacity onPress={toggleRecording}>
                        <Animated.View 
                            style={[
                                styles.micButton, 
                                isRecording && styles.micButtonActive,
                                { transform: [{ scale: pulseAnim }] }
                            ]}
                        >
                            {isRecording ? (
                                <View style={styles.stopIconInner} />
                            ) : (
                                <IconSymbol name="mic.fill" size={24} color="white" />
                            )}
                        </Animated.View>
                    </TouchableOpacity>
                </View>
             )}
          </View>

        </View>
      </View>
    </Modal>
  );
}


const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalView: {
    backgroundColor: AppColors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    height: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
    backgroundColor: AppColors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  headerTitle: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: AppColors.textPrimary,
  },
  closeButton: {
    padding: Spacing.sm,
  },
  chatArea: {
    flex: 1,
    padding: Spacing.md,
  },
  chatContent: {
    paddingBottom: Spacing.xl,
  },
  messageBubble: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    maxWidth: '80%',
    marginBottom: Spacing.md,
  },
  userBubble: {
    backgroundColor: AppColors.primary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 2,
  },
  botBubble: {
    backgroundColor: AppColors.surface,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  messageText: {
    fontSize: Typography.base,
    lineHeight: 22,
  },
  userText: {
    color: AppColors.textInverse,
  },
  botText: {
    color: AppColors.textPrimary,
  },
  loadingBubble: {
      alignSelf: 'flex-start',
      padding: Spacing.md,
      backgroundColor: AppColors.surface,
      borderRadius: BorderRadius.lg,
      marginBottom: Spacing.md,
  },
  inputArea: {
      flexDirection: 'row',
      padding: Spacing.md,
      backgroundColor: AppColors.surface,
      borderTopWidth: 1,
      borderTopColor: AppColors.border,
      alignItems: 'center',
      paddingBottom: Platform.OS === 'ios' ? 34 : Spacing.md,
  },
  input: {
      flex: 1,
      backgroundColor: AppColors.surfaceAlt,
      padding: Spacing.md,
      borderRadius: BorderRadius.full,
      fontSize: Typography.base,
      marginRight: Spacing.md,
  },
  sendButton: {
      backgroundColor: AppColors.primary,
      width: 44,
      height: 44,
      borderRadius: BorderRadius.full,
      justifyContent: 'center',
      alignItems: 'center',
  },
  micButton: {
      backgroundColor: AppColors.danger, // Red for recording
      width: 50,
      height: 50,
      borderRadius: BorderRadius.full,
      justifyContent: 'center',
      alignItems: 'center',
      ...Shadows.md,
  },
  micButtonActive: {
      backgroundColor: '#DC2626',
  },
  micButtonContainer: {
      position: 'relative',
      justifyContent: 'center',
      alignItems: 'center',
  },
  rippleRing: {
      position: 'absolute',
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: '#DC2626',
  },
  rippleRingSecond: {
      backgroundColor: '#EF4444',
  },
  stopIconInner: {
      width: 14,
      height: 14,
      backgroundColor: 'white',
      borderRadius: 2,
  },
  // Bus card styles
  busCardsContainer: {
      width: '100%',
      marginTop: Spacing.sm,
  },
  busCard: {
      backgroundColor: AppColors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.md,
      marginBottom: Spacing.sm,
      borderWidth: 1,
      borderColor: AppColors.borderLight,
      ...Shadows.sm,
  },
  busCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.sm,
  },
  busIdBadge: {
      backgroundColor: AppColors.primary,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 4,
      borderRadius: BorderRadius.sm,
      marginRight: Spacing.sm,
  },
  busIdText: {
      color: 'white',
      fontSize: Typography.sm,
      fontWeight: '600',
  },
  routeName: {
      fontSize: Typography.base,
      fontWeight: '600',
      color: AppColors.textPrimary,
      flex: 1,
  },
  busCardInfo: {
      marginBottom: Spacing.sm,
  },
  busInfoText: {
      fontSize: Typography.sm,
      color: AppColors.textSecondary,
      marginBottom: 2,
  },
  busCardActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: Spacing.sm,
  },
  viewDetailsBtn: {
      flex: 1,
      backgroundColor: AppColors.surfaceAlt,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
  },
  viewDetailsBtnText: {
      color: AppColors.textPrimary,
      fontWeight: '600',
      fontSize: Typography.sm,
  },
  bookTicketBtn: {
      flex: 1,
      backgroundColor: AppColors.primary,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
  },
  bookTicketBtnText: {
      color: 'white',
      fontWeight: '600',
      fontSize: Typography.sm,
  },
});
