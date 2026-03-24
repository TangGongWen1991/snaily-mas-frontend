"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Session, AgentMode } from '@/lib/types';
import {
  getCurrentSession,
  createSession,
  updateSession,
  deleteSession,
  getSessions,
  getLatestSession,
  setCurrentSession,
} from '@/lib/session';
import { getAuthToken } from '@/lib/api-client';

interface SessionContextType {
  currentSession: Session | null;
  sessions: Session[];
  loadingHistory: boolean;
  createNewSession: (mode: AgentMode, title?: string) => Promise<Session>;
  switchSession: (sessionId: string) => void;
  updateCurrentSession: (updates: Partial<Session>) => void;
  deleteSessionById: (sessionId: string) => void;
  refreshSessions: () => Promise<void>;
  getLatestSessionByMode: (mode: string) => Session | null;
  setLoadingHistory: (loading: boolean) => void;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [currentSession, setCurrentSessionState] = useState<Session | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const refreshSessions = async () => {
    try {
      const allSessions = await getSessions();
      setSessions(allSessions);
      
      let current = await getCurrentSession();
      
      // 如果没有当前会话但有历史会话，自动加载最新的一个
      if (!current && allSessions.length > 0) {
        current = await getLatestSession();
        if (current) {
          setCurrentSession(current.id);
        }
      }
      
      setCurrentSessionState(current);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    refreshSessions();
  }, []);

  const createNewSession = async (mode: AgentMode, title?: string): Promise<Session> => {
    const session = await createSession(mode, title);
    // 添加到会话列表并设为当前
    setSessions(prev => [session, ...prev]);
    setCurrentSessionState(session);
    return session;
  };

  const switchSession = async (sessionId: string) => {
    setCurrentSession(sessionId);
    // 从现有列表中找到对应的会话
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionState(session);
    }
  };

  const updateCurrentSession = async (updates: Partial<Session>) => {
    if (currentSession) {
      console.log('[DEBUG] updateCurrentSession called:', updates);
      
      // 先本地更新状态
      setSessions(prev => prev.map(s => 
        s.id === currentSession.id 
          ? { ...s, ...updates }
          : s
      ));
      setCurrentSessionState(prev => prev ? { ...prev, ...updates } : null);
      console.log('[DEBUG] Local state updated, new messageCount:', updates.messageCount);
      
      // 再调用 API
      await updateSession(currentSession.id, updates);
      console.log('[DEBUG] API call completed');
    }
  };

  const deleteSessionById = async (sessionId: string) => {
    await deleteSession(sessionId);
    await refreshSessions();
  };

  // 获取指定模式的最近会话
  const getLatestSessionByMode = (mode: string): Session | null => {
    const modeSessions = sessions.filter(s => s.mode === mode);
    if (modeSessions.length > 0) {
      // 按 updatedAt 排序，取最新的
      return modeSessions.sort((a, b) => b.updatedAt - a.updatedAt)[0];
    }
    return null;
  };

  return (
    <SessionContext.Provider
      value={{
        currentSession,
        sessions,
        loadingHistory,
        createNewSession,
        switchSession,
        updateCurrentSession,
        deleteSessionById,
        refreshSessions,
        getLatestSessionByMode,
        setLoadingHistory,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}