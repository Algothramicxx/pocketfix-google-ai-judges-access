import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { collection, query, where, onSnapshot, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';

export default function NotificationToasts() {
  const user = useAuthStore(state => state.user);
  const [notification, setNotification] = useState<any>(null);

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      where('read', '==', false),
      orderBy('timestamp', 'desc'),
      limit(1)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          setNotification({ id: change.doc.id, ...change.doc.data() });
          
          // Auto hide after 5 seconds
          setTimeout(() => {
            dismissNotification(change.doc.id);
          }, 5000);
        }
      });
    });

    return () => unsub();
  }, [user]);

  const dismissNotification = async (id: string) => {
    setNotification(null);
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error('Failed to dismiss notification', err);
    }
  };

  if (!notification) return null;

  return (
    <View className="absolute top-12 left-4 right-4 z-50">
      <TouchableOpacity 
        className="bg-gray-900 rounded-xl p-4 shadow-lg flex-row items-center border-l-4 border-primary-500"
        onPress={() => dismissNotification(notification.id)}
      >
        <View className="flex-1">
          <Text className="text-white font-bold text-base">{notification.title}</Text>
          <Text className="text-gray-300 text-sm mt-1">{notification.body}</Text>
        </View>
        <Text className="text-gray-400 font-bold ml-2">✕</Text>
      </TouchableOpacity>
    </View>
  );
}
