// src/hooks/useNotifications.js
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import io from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  
  const socketRef = useRef(null);
  const hasInitialized = useRef(false);

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    if (!user?.uid) return;

    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${user.uid}?limit=20`
      );
      
      if (!response.ok) throw new Error('Failed to fetch notifications');
      
      const data = await response.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId) => {
    if (!notificationId) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${notificationId}/read`,
        { method: 'PUT' }
      );

      if (response.ok) {
        setNotifications(prev =>
          prev.map(notif =>
            notif._id === notificationId
              ? { ...notif, isRead: true, readAt: new Date() }
              : notif
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (!user?.uid) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/read-all/${user.uid}`,
        { method: 'PUT' }
      );

      if (response.ok) {
        setNotifications(prev =>
          prev.map(notif => ({ ...notif, isRead: true, readAt: new Date() }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  }, [user?.uid]);

  // Delete notification
  const deleteNotification = useCallback(async (notificationId) => {
    if (!notificationId || !user?.uid) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${notificationId}?userId=${user.uid}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        setNotifications(prev => prev.filter(n => n._id !== notificationId));
        // Recalculate unread count
        setUnreadCount(prev => {
          const wasUnread = notifications.find(n => n._id === notificationId)?.isRead === false;
          return wasUnread ? Math.max(0, prev - 1) : prev;
        });
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  }, [user?.uid, notifications]);

  // Initialize Socket.IO connection
  useEffect(() => {
    if (!user?.uid || hasInitialized.current) return;

    hasInitialized.current = true;

    // Initialize socket connection
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
      setConnected(true);
      
      // Join user's notification room
      socket.emit('join', user.uid);
    });

    socket.on('connected', (data) => {
      console.log('🔔 Notification service ready:', data);
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnected(false);
    });

    // Listen for new notifications
    socket.on('new_notification', (notification) => {
      console.log('🔔 New notification received:', notification);
      
      // Add to notifications list
      setNotifications(prev => [notification, ...prev]);
      
      // Increment unread count
      setUnreadCount(prev => prev + 1);

      // Optional: Show browser notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: notification.actorAvatar || '/icon.png',
          badge: '/icon.png',
          tag: notification._id,
        });
      }
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        console.log('🔌 Disconnecting socket...');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      hasInitialized.current = false;
    };
  }, [user?.uid]);

  // Fetch initial notifications once
  useEffect(() => {
    if (user?.uid && !hasInitialized.current) {
      fetchNotifications();
    }
  }, [user?.uid, fetchNotifications]);

  // Request browser notification permission
  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  }, []);

  return {
    notifications,
    unreadCount,
    loading,
    connected,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    fetchNotifications,
    requestNotificationPermission
  };
}