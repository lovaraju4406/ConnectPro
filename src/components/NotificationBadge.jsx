'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Bell } from 'lucide-react';

export default function NotificationBadge() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      // Poll every 30 seconds
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${user.uid}/unread/count`
      );
      const data = await response.json();
      setCount(data.count);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  if (count === 0) return null;

  return (
    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center">
      <span className="text-xs text-white font-semibold">
        {count > 9 ? '9+' : count}
      </span>
    </div>
  );
}