/**
 * 会话管理工具
 * 基于后端 API 存储会话，支持多用户
 */

import { Session, AgentMode } from './types';
import { nanoid } from 'nanoid';
import * as api from './api-client';

const CURRENT_SESSION_KEY = 'lc-snailymas-current-session';

interface SessionData {
  id?: number;
  session_id: string;
  title: string;
  mode: string;
  thread_id?: string;
  user_id?: number;
  message_count?: number;
  created_at?: string;
  updated_at?: string;
}

function convertToSession(data: SessionData): Session {
  return {
    id: data.session_id || String(data.id),
    session_id: data.session_id,
    title: data.title,
    mode: data.mode as AgentMode,
    threadId: data.thread_id,
    userId: data.user_id,
    createdAt: data.created_at ? new Date(data.created_at).getTime() : Date.now(),
    updatedAt: data.updated_at ? new Date(data.updated_at).getTime() : Date.now(),
    messageCount: data.message_count || 0,
  };
}

export async function getSessions(): Promise<Session[]> {
  try {
    const sessions = await api.getSessions();
    return sessions.map(convertToSession);
  } catch (error) {
    console.error('Failed to load sessions:', error);
    return [];
  }
}

export async function getLatestSession(): Promise<Session | null> {
  try {
    const session = await api.getLatestSession();
    if (!session) return null;
    return convertToSession(session);
  } catch (error) {
    console.error('Failed to get latest session:', error);
    return null;
  }
}

export async function createSession(mode: AgentMode, title?: string): Promise<Session> {
  const data = await api.createSession({
    title: title || `新对话 - ${getModeLabel(mode)}`,
    mode,
  });
  const session = convertToSession(data);
  setCurrentSession(session.id);
  return session;
}

export async function updateSession(sessionId: string, updates: Partial<Session>): Promise<void> {
  try {
    await api.updateSession(sessionId, {
      title: updates.title,
      message_count: updates.messageCount,
    });
  } catch (error) {
    console.error('Failed to update session:', error);
  }
}

export async function deleteSession(sessionId: string): Promise<void> {
  try {
    await api.deleteSession(sessionId);
    if (getCurrentSessionId() === sessionId) {
      clearCurrentSession();
    }
  } catch (error) {
    console.error('Failed to delete session:', error);
  }
}

export function getCurrentSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CURRENT_SESSION_KEY);
}

export function setCurrentSession(sessionId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CURRENT_SESSION_KEY, sessionId);
}

export function clearCurrentSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CURRENT_SESSION_KEY);
}

export async function getCurrentSession(): Promise<Session | null> {
  const sessionId = getCurrentSessionId();
  if (!sessionId) return null;
  
  try {
    const data = await api.getSession(sessionId);
    return convertToSession(data);
  } catch (error) {
    return null;
  }
}

export async function getSessionsByMode(mode: AgentMode): Promise<Session[]> {
  const sessions = await getSessions();
  return sessions.filter(s => s.mode === mode);
}

export function getModeLabel(mode: AgentMode): string {
  const labels: Record<AgentMode, string> = {
    'basic-agent': '基础对话',
    'rag': 'RAG 问答',
    'workflow': '学习工作流',
    'deep-research': '深度研究',
    'guarded': '安全模式',
  };
  return labels[mode] || mode;
}

export function getModeDescription(mode: AgentMode): string {
  const descriptions: Record<AgentMode, string> = {
    'basic-agent': '基础智能体对话，支持工具调用',
    'rag': '基于文档的问答，支持来源引用',
    'workflow': 'LangGraph 学习任务工作流',
    'deep-research': 'DeepAgents 深度研究模式',
    'guarded': '带安全过滤的对话模式',
  };
  return descriptions[mode] || '';
}