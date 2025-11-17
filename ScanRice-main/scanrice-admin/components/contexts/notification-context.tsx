"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  getDocs, // We'll use getDocs instead of getCountFromServer for filtered queries
  getCountFromServer // Still useful for collections that don't need filtering
} from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

interface NotificationContextType {
  feedbackCount: number;
  announcementsCount: number;
  diseasesCount: number;
  solutionsCount: number;
  plantingInfoCount: number;
  refreshCounts: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  feedbackCount: 0,
  announcementsCount: 0,
  diseasesCount: 0,
  solutionsCount: 0,
  plantingInfoCount: 0,
  refreshCounts: () => {},
});

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [announcementsCount, setAnnouncementsCount] = useState(0);
  const [diseasesCount, setDiseasesCount] = useState(0);
  const [solutionsCount, setSolutionsCount] = useState(0);
  const [plantingInfoCount, setPlantingInfoCount] = useState(0);

  const refreshCounts = async () => {
    try {
      // ✅ Get feedback count — ONLY New & Unreplied
      const feedbackCol = collection(db, 'feedback');
      const feedbackQuery = query(
        feedbackCol,
        where('status', '==', 'New')
        // We'll filter client-side for "no response" since Firestore doesn't support "!= null" easily
      );
      
      const feedbackSnapshot = await getDocs(feedbackQuery);
      const unrepliedNewCount = feedbackSnapshot.docs.filter(doc => {
        const data = doc.data();
        // Only count if no response or response is empty
        return !data.response || data.response.trim() === "";
      }).length;
      
      setFeedbackCount(unrepliedNewCount);

      // Get announcements count
      const announcementsQuery = query(collection(db, 'announcements'));
      const announcementsSnapshot = await getCountFromServer(announcementsQuery);
      setAnnouncementsCount(announcementsSnapshot.data().count);

      // Get diseases count
      const diseasesQuery = query(collection(db, 'diseases'));
      const diseasesSnapshot = await getCountFromServer(diseasesQuery);
      setDiseasesCount(diseasesSnapshot.data().count);

      // Get solutions count
      const solutionsQuery = query(collection(db, 'solutions'));
      const solutionsSnapshot = await getCountFromServer(solutionsQuery);
      setSolutionsCount(solutionsSnapshot.data().count);

      // Get planting info count
      const plantingInfoQuery = query(collection(db, 'plantingInfo'));
      const plantingInfoSnapshot = await getCountFromServer(plantingInfoQuery);
      setPlantingInfoCount(plantingInfoSnapshot.data().count);
    } catch (error) {
      console.error('Error fetching counts:', error);
    }
  };

  useEffect(() => {
    let unsubscribes: Array<() => void> = [];
    let mounted = true;

    const setup = async (user: User | null) => {
      // Don’t query until authenticated to avoid permission-denied spam
      if (!user || !mounted) return;

      // Initial fetch
      await refreshCounts();

      // Real-time listeners (wrap each in try/catch to tolerate rules)
      try {
        unsubscribes.push(onSnapshot(query(collection(db, 'feedback')), () => refreshCounts()));
      } catch {}
      try {
        unsubscribes.push(onSnapshot(query(collection(db, 'announcements')), () => refreshCounts()));
      } catch {}
      try {
        unsubscribes.push(onSnapshot(query(collection(db, 'diseases')), () => refreshCounts()));
      } catch {}
      try {
        unsubscribes.push(onSnapshot(query(collection(db, 'solutions')), () => refreshCounts()));
      } catch {}
      try {
        unsubscribes.push(onSnapshot(query(collection(db, 'plantingInfo')), () => refreshCounts()));
      } catch {}
    };

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      // Clean up previous listeners when auth changes
      unsubscribes.forEach((fn) => fn());
      unsubscribes = [];
      setup(user);
    });

    return () => {
      mounted = false;
      unsubAuth();
      unsubscribes.forEach((fn) => fn());
    };
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        feedbackCount,
        announcementsCount,
        diseasesCount,
        solutionsCount,
        plantingInfoCount,
        refreshCounts,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};