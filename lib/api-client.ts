/**
 * API 客户端 - 封装对 Python 后端 HTTP API 的调用
 * 用户前端使用，调用 /auth 前缀的 API
 */

import { Session, AgentMode } from './types';
import { clearCurrentSession } from './session';

const API_BASE_URL = ''; // Use relative URL - Next.js rewrites handle proxy

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;
let refreshAttempted = false;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshAttempted) {
    return false;
  }
  refreshAttempted = true;
  
  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) {
    return false;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: currentRefreshToken }),
    });

    if (!response.ok) {
      clearAuth();
      return false;
    }

    const data = await response.json();
    setAuthToken(data.access_token);
    setRefreshToken(data.refresh_token);
    return true;
  } catch (error) {
    clearAuth();
    return false;
  } finally {
    refreshAttempted = false;
  }
}

async function requestWithRefresh<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  let response = await fetch(url, {
    ...options,
    headers,
  });
  
  if (response.status === 401 && 
      !endpoint.includes('/auth/login') && 
      !endpoint.includes('/auth/refresh') &&
      getRefreshToken()) {
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = refreshAccessToken().then(success => {
        isRefreshing = false;
        return success;
      });
    }
    
    const success = await refreshPromise;
    if (success) {
      const newToken = getAuthToken();
      headers['Authorization'] = `Bearer ${newToken}`;
      response = await fetch(url, {
        ...options,
        headers,
      });
    } else {
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('登录已过期，请重新登录');
    }
  }
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || error.detail || `HTTP ${response.status}: ${response.statusText}`);
  }
  
  return response.json();
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  return requestWithRefresh<T>(endpoint, options);
}

// ==================== Token 管理 ====================

let authToken: string | null = null;
let refreshToken: string | null = null;

export type UserInfo = {
  id: number;
  username: string;
  email?: string;
  nickname?: string;
  tenant_id: number;
  is_superuser: boolean;
};

let currentUser: UserInfo | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }
}

export function setRefreshToken(token: string | null) {
  refreshToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('refresh_token', token);
    } else {
      localStorage.removeItem('refresh_token');
    }
  }
}

export function getRefreshToken(): string | null {
  if (refreshToken) return refreshToken;
  if (typeof window !== 'undefined') {
    return localStorage.getItem('refresh_token');
  }
  return null;
}

export function getAuthToken(): string | null {
  if (authToken) return authToken;
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token');
  }
  return null;
}

export function setCurrentUser(user: UserInfo | null) {
  currentUser = user;
  if (typeof window !== 'undefined') {
    if (user) {
      localStorage.setItem('current_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('current_user');
    }
  }
}

export function getStoredUser(): UserInfo | null {
  if (currentUser) return currentUser;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('current_user');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function clearAuth() {
  authToken = null;
  refreshToken = null;
  currentUser = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
  }
}

// ==================== 认证 API ====================

export async function login(username: string, password: string): Promise<{
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserInfo;
}> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: '登录失败' }));
    throw new Error(error.detail || '登录失败');
  }
  
  const data = await response.json();
  setAuthToken(data.access_token);
  setRefreshToken(data.refresh_token);
  setCurrentUser(data.user);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await request('/auth/logout', {
      method: 'POST',
    });
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    clearAuth();
    clearCurrentSession();
  }
}

export async function register(data: {
  username: string;
  password: string;
  email?: string;
  nickname?: string;
}): Promise<any> {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCurrentUser(): Promise<UserInfo> {
  return request('/auth/me', {
    method: 'GET',
  });
}

// ==================== 用户信息 API ====================

export async function getMyPermissions(): Promise<any[]> {
  return request('/auth/my-permissions', {
    method: 'GET',
  });
}

export async function getMyKnowledgeBases(): Promise<any[]> {
  return request('/auth/my-knowledge-bases', {
    method: 'GET',
  });
}

export async function getUserSettings(): Promise<any> {
  return request('/auth/settings', {
    method: 'GET',
  });
}

export async function updateUserSettings(settings: any): Promise<any> {
  return request('/auth/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

// ==================== 租户模块 API ====================

export async function getTenantModules(): Promise<{
  modules: string[];
  quotas: Record<string, number>;
}> {
  return request('/auth/tenant/modules', {
    method: 'GET',
  });
}

// ==================== 聊天 API ====================

export async function chat(chatRequest: ChatRequest): Promise<ChatResponse> {
  return request<ChatResponse>('/chat', {
    method: 'POST',
    body: JSON.stringify(chatRequest),
  });
}

export async function chatStream(chatRequest: ChatRequest): Promise<Response> {
  const url = `${API_BASE_URL}/chat/stream`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(chatRequest),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}: ${response.statusText}`);
  }
  
  return response;
}

// ==================== 模型 API ====================

export type AvailableModel = {
  id: string;
  name: string;
  type: string;
  provider: string;
  model: string;
  is_default: boolean;
  enabled: boolean;
};

export async function getAvailableModelList(): Promise<AvailableModel[]> {
  return request('/auth/models', {
    method: 'GET',
  });
}

// ==================== RAG Flow API ====================

export async function ragflowRetrieve(params: {
  question: string;
  datasetIds: string[];
  topK?: number;
  similarityThreshold?: number;
  keyword?: boolean;
}): Promise<{
  results: Array<{
    chunkId: string;
    content: string;
    documentId: string;
    documentName: string;
    score: number;
  }>;
  total: number;
}> {
  return request('/ragflow/retrieve', {
    method: 'POST',
    body: JSON.stringify({
      question: params.question,
      dataset_ids: params.datasetIds,
      top_k: params.topK || 10,
      similarity_threshold: params.similarityThreshold || 0.2,
      keyword: params.keyword || false,
    }),
  });
}

export async function ragflowQuery(params: {
  query: string;
  datasetIds: string[];
  topK?: number;
  returnSources?: boolean;
  useAgent?: boolean;
}): Promise<{
  answer: string;
  sources: string[];
  retrievedDocuments: Array<{
    content: string;
    documentName: string;
    score: number;
  }>;
}> {
  return request('/ragflow/query', {
    method: 'POST',
    body: JSON.stringify({
      query: params.query,
      dataset_ids: params.datasetIds,
      top_k: params.topK || 4,
      return_sources: params.returnSources ?? true,
      use_agent: params.useAgent ?? true,
    }),
  });
}

export async function ragflowListDatasets(): Promise<
  Array<{
    id: string;
    name: string;
    description: string;
    document_count: number;
  }>
> {
  return request('/ragflow/datasets', {
    method: 'GET',
  });
}

export async function getRagflowMyDatasets(): Promise<any[]> {
  return request('/ragflow/my-datasets', {
    method: 'GET',
  });
}

export async function ragflowHealthCheck(): Promise<{
  status: string;
  baseUrl?: string;
  message?: string;
}> {
  return request('/ragflow/health', {
    method: 'GET',
  });
}

// ==================== Deep Research API ====================

export async function startDeepResearch(params: {
  query: string;
  threadId?: string;
  researchDepth?: string;
  enableWebSearch?: boolean;
  enableDocAnalysis?: boolean;
  indexName?: string;
}): Promise<{
  status: string;
  thread_id: string;
  message: string;
  estimated_time: string;
}> {
  return request('/deep-research/start', {
    method: 'POST',
    body: JSON.stringify({
      query: params.query,
      thread_id: params.threadId,
      research_depth: params.researchDepth || 'standard',
      enable_web_search: params.enableWebSearch ?? true,
      enable_doc_analysis: params.enableDocAnalysis ?? false,
      index_name: params.indexName,
    }),
  });
}

export async function getDeepResearchStatus(threadId: string): Promise<{
  status: string;
  thread_id: string;
  current_step: string;
  progress: number;
  message: string;
}> {
  return request(`/deep-research/status/${threadId}`);
}

export async function getDeepResearchResult(threadId: string): Promise<{
  status: string;
  thread_id: string;
  query: string;
  final_report: string;
}> {
  return request(`/deep-research/result/${threadId}`);
}

// ==================== Deep TVMind API ====================

export async function startTVMindThink(params: {
  query: string;
  threadId?: string;
  depth?: string;
  enableWebSearch?: boolean;
  enableDocAnalysis?: boolean;
}): Promise<{
  status: string;
  thread_id: string;
  message: string;
  estimated_time: string;
}> {
  return request('/deep-tvmind/start', {
    method: 'POST',
    body: JSON.stringify({
      query: params.query,
      thread_id: params.threadId,
      TVMindThink_depth: params.depth || 'standard',
      enable_web_search: params.enableWebSearch ?? true,
      enable_doc_analysis: params.enableDocAnalysis ?? false,
    }),
  });
}

export async function getTVMindStatus(threadId: string): Promise<{
  status: string;
  thread_id: string;
  current_step: string;
  progress: number;
  message: string;
}> {
  return request(`/deep-tvmind/status/${threadId}`);
}

export async function getTVMindResult(threadId: string): Promise<{
  status: string;
  thread_id: string;
  query: string;
  intent?: string;
  intent_type?: string;
  web_search_result?: string;
}> {
  return request(`/deep-tvmind/result/${threadId}`);
}

// ==================== 会话管理 API ====================

export interface Session {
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

export async function getSessions(mode?: string, limit = 50): Promise<Session[]> {
  const params = new URLSearchParams();
  if (mode) params.set('mode', mode);
  params.set('limit', String(limit));
  
  const response = await fetch(`${API_BASE_URL}/sessions?${params}`, {
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || '获取会话列表失败');
  }
  
  return response.json();
}

export async function getLatestSession(): Promise<Session | null> {
  const response = await fetch(`${API_BASE_URL}/sessions/latest`, {
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error('获取最新会话失败');
  }
  
  return response.json();
}

export async function createSession(data: {
  title?: string;
  mode: string;
  thread_id?: string;
}): Promise<Session> {
  const response = await fetch(`${API_BASE_URL}/sessions`, {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${getAuthToken()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || '创建会话失败');
  }
  
  return response.json();
}

export async function getSession(sessionId: string): Promise<Session> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`, {
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    throw new Error('获取会话失败');
  }
  
  return response.json();
}

export async function updateSession(
  sessionId: string,
  data: { title?: string; message_count?: number }
): Promise<Session> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`, {
    method: 'PATCH',
    headers: { 
      'Authorization': `Bearer ${getAuthToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  
  console.log('[DEBUG] updateSession response:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.log('[DEBUG] updateSession error:', errorText);
    throw new Error('更新会话失败');
  }
  
  return response.json();
}

export async function deleteSession(sessionId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    throw new Error('删除会话失败');
  }
}

// ==================== 会话消息 API ====================

export interface SessionMessage {
  id: number;
  session_id: number;
  role: string;
  content: string;
  extra_data: Record<string, any> | null;
  created_at: string;
}

export async function getSessionMessages(sessionId: string): Promise<SessionMessage[]> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages`, {
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    throw new Error('获取消息失败');
  }
  
  return response.json();
}

export async function addSessionMessage(
  sessionId: string,
  data: { role: string; content: string; extra_data?: Record<string, any> }
): Promise<SessionMessage> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${getAuthToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  
  console.log('[DEBUG] addSessionMessage response:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.log('[DEBUG] addSessionMessage error:', errorText);
    throw new Error('添加消息失败');
  }
  
  return response.json();
}

export async function deleteSessionMessage(sessionId: string, messageId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages/${messageId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    throw new Error('删除消息失败');
  }
}

export interface SessionWithMessages {
  session: Session;
  messages: SessionMessage[];
}

export async function getSessionWithMessages(sessionId: string): Promise<SessionWithMessages> {
  const token = getAuthToken();
  const currentUser = typeof window !== 'undefined' ? localStorage.getItem('current_user') : null;
  const fullUrl = `${API_BASE_URL}/sessions/${sessionId}/with-messages`;
  console.log('[DEBUG] getSessionWithMessages called');
  console.log('[DEBUG]   token:', token ? 'exists' : 'missing');
  console.log('[DEBUG]   currentUser:', currentUser);
  console.log('[DEBUG]   sessionId:', sessionId);
  console.log('[DEBUG]   fullUrl:', fullUrl);
  
  const response = await fetch(fullUrl, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  
  console.log('[DEBUG] getSessionWithMessages response:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.log('[DEBUG] getSessionWithMessages error:', errorText);
    throw new Error(`获取会话和消息失败: ${response.status} - ${errorText}`);
  }
  
  return response.json();
}

export async function bulkAddSessionMessages(
  sessionId: string,
  messages: Array<{ role: string; content: string; extra_data?: Record<string, any> }>
): Promise<SessionMessage[]> {
  const token = getAuthToken();
  console.log('[DEBUG] bulkAddSessionMessages called, token:', token ? 'exists' : 'missing', 'sessionId:', sessionId);
  
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages/bulk`, {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messages }),
  });
  
  console.log('[DEBUG] bulkAddSessionMessages response:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.log('[DEBUG] bulkAddSessionMessages error:', errorText);
    throw new Error('批量添加消息失败');
  }
  
  return response.json();
}

export async function clearSessionMessages(sessionId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages/bulk`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${getAuthToken()}` },
  });
  
  if (!response.ok) {
    throw new Error('清空消息失败');
  }
}
