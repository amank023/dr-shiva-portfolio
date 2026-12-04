import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getContent } from '../services/api';

const ContentContext = createContext(null);
const CACHED_CONTENT_KEY = '@dr_shiva_cached_content';
const DEFAULT_AVATAR = require('../../assets/doctor.jpg');

export function resolveDoctorPhotoSource(photo) {
  if (
    typeof photo === 'string' &&
    (photo.startsWith('http://') ||
      photo.startsWith('https://') ||
      photo.startsWith('data:image'))
  ) {
    return { uri: photo };
  }
  return DEFAULT_AVATAR;
}

export function ContentProvider({ children }) {
  const [content, setContent] = useState(null);

  const persistCache = useCallback(async (data) => {
    try {
      if (data && typeof data === 'object') {
        await AsyncStorage.setItem(CACHED_CONTENT_KEY, JSON.stringify(data));
      }
    } catch (_) {}
  }, []);

  const applyContent = useCallback(
    (nextContent) => {
      if (!nextContent || typeof nextContent !== 'object') return;
      setContent(nextContent);
      persistCache(nextContent);
    },
    [persistCache]
  );

  const refreshContent = useCallback(async () => {
    try {
      const data = await getContent();
      if (data && typeof data === 'object') {
        setContent(data);
        persistCache(data);
      }
      return data;
    } catch (_) {
      return null;
    }
  }, [persistCache]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(CACHED_CONTENT_KEY);
        if (cached && mounted) {
          setContent(JSON.parse(cached));
        }
      } catch (_) {}
      if (mounted) {
        refreshContent();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshContent]);

  const value = useMemo(() => {
    const p = content?.profile || {};
    const doctorName = (p.name || '').trim() || 'Dr. Shiva Singh';
    const doctorSpecialty = (p.specialty || '').trim() || 'Critical Care Specialist';
    const doctorDegrees = (p.degrees || '').trim() || 'MBBS, B.Sc. CCM';
    const doctorRegNo = (p.regNo || '').trim() || '79855';
    const doctorPhoto = p.photo || '/doctor.jpg';
    const doctorPhotoSource = resolveDoctorPhotoSource(doctorPhoto);

    return {
      content,
      profile: p,
      doctorName,
      doctorSpecialty,
      doctorDegrees,
      doctorRegNo,
      doctorPhoto,
      doctorPhotoSource,
      refreshContent,
      applyContent
    };
  }, [content, refreshContent, applyContent]);

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function usePortfolioContent() {
  return useContext(ContentContext);
}
