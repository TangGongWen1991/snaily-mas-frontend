/**
 * 管理后台 API 客户端
 * 封装对 Python 后端管理端 API 的 HTTP 调用
 * 使用 /admin/auth 前缀
 */

// 后端 API 基础 URL
const API_BASE_URL = '';

/**
 * 通用请求函数
 */
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;
let refreshAttempted = false;

async function refreshAdminToken(): Promise<boolean> {
  if (refreshAttempted) {
    return false;
  }
  refreshAttempted = true;
  
  const currentRefreshToken = getAdminRefreshToken();
  if (!currentRefreshToken) {
    return false;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/admin/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: currentRefreshToken }),
    });

    if (!response.ok) {
      clearAdminAuth();
      return false;
    }

    const data = await response.json();
    setAdminToken(data.access_token);
    setAdminRefreshToken(data.refresh_token);
    return true;
  } catch (error) {
    clearAdminAuth();
    return false;
  } finally {
    refreshAttempted = false;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  let token = getAdminToken();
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
      getAdminRefreshToken()) {
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = refreshAdminToken().then(success => {
        isRefreshing = false;
        return success;
      });
    }
    
    const success = await refreshPromise;
    if (success) {
      token = getAdminToken();
      headers['Authorization'] = `Bearer ${token}`;
      response = await fetch(url, {
        ...options,
        headers,
      });
    } else {
      if (typeof window !== 'undefined') {
        window.location.href = '/admin/login';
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

// ==================== Token 管理 ====================

let adminToken: string | null = null;
let adminRefreshToken: string | null = null;

export type AdminUserInfo = {
  id: number;
  username: string;
  email?: string;
  nickname?: string;
  tenant_id: number;
  is_superuser: boolean;
  roles: string[];
};

let adminUser: AdminUserInfo | null = null;

export function setAdminToken(token: string | null) {
  adminToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('admin_token', token);
    } else {
      localStorage.removeItem('admin_token');
    }
  }
}

export function setAdminRefreshToken(token: string | null) {
  adminRefreshToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('admin_refresh_token', token);
    } else {
      localStorage.removeItem('admin_refresh_token');
    }
  }
}

export function getAdminRefreshToken(): string | null {
  if (adminRefreshToken) return adminRefreshToken;
  if (typeof window !== 'undefined') {
    return localStorage.getItem('admin_refresh_token');
  }
  return null;
}

export function getAdminToken(): string | null {
  if (adminToken) return adminToken;
  if (typeof window !== 'undefined') {
    return localStorage.getItem('admin_token');
  }
  return null;
}

export function setAdminUser(user: AdminUserInfo | null) {
  adminUser = user;
  if (typeof window !== 'undefined') {
    if (user) {
      localStorage.setItem('admin_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('admin_user');
    }
  }
}

export function getStoredAdminUser(): AdminUserInfo | null {
  if (adminUser) return adminUser;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('admin_user');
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

export function clearAdminAuth() {
  adminToken = null;
  adminRefreshToken = null;
  adminUser = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_refresh_token');
    localStorage.removeItem('admin_user');
  }
}

// ==================== 认证 API ====================

/**
 * 管理员登录
 */
export async function adminLogin(username: string, password: string): Promise<{
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: AdminUserInfo;
}> {
  const response = await fetch(`${API_BASE_URL}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: '登录失败' }));
    throw new Error(error.detail || '登录失败');
  }
  
  const data = await response.json();
  setAdminToken(data.access_token);
  setAdminRefreshToken(data.refresh_token);
  setAdminUser(data.user);
  return data;
}

/**
 * 管理员退出登录
 */
export async function adminLogout(): Promise<void> {
  try {
    await request('/admin/auth/logout', {
      method: 'POST',
    });
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    clearAdminAuth();
  }
}

/**
 * 获取当前管理员信息
 */
export async function getCurrentAdmin(): Promise<AdminUserInfo> {
  return request('/admin/auth/me', {
    method: 'GET',
  });
}

/**
 * 用户注册（管理员可以创建用户）
 */
export async function registerUser(data: {
  username: string;
  password: string;
  email?: string;
  phone?: string;
  nickname?: string;
  tenant_id?: number;
  group_ids?: number[];
  role_ids?: number[];
}): Promise<any> {
  return request('/admin/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== 用户管理 API ====================

/**
 * 获取用户列表
 */
export async function getUsers(skip = 0, limit = 20): Promise<any[]> {
  return request(`/admin/auth/users?skip=${skip}&limit=${limit}`, {
    method: 'GET',
  });
}

/**
 * 管理员创建用户（在租户内）
 */
export async function createUser(data: {
  username: string;
  password: string;
  email?: string;
  phone?: string;
  nickname?: string;
  tenant_id?: number;
  group_ids?: number[];
  role_ids?: number[];
}): Promise<any> {
  return request('/admin/auth/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 获取用户详情
 */
export async function getUser(userId: number): Promise<any> {
  return request(`/admin/auth/users/${userId}`, {
    method: 'GET',
  });
}

/**
 * 更新用户
 */
export async function updateUser(userId: number, data: {
  email?: string;
  phone?: string;
  nickname?: string;
  avatar?: string;
  status?: string;
}): Promise<any> {
  return request(`/admin/auth/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 删除用户
 */
export async function deleteUser(userId: number): Promise<void> {
  return request(`/admin/auth/users/${userId}`, {
    method: 'DELETE',
  });
}

// ==================== 角色管理 API ====================

/**
 * 获取角色列表
 */
export async function getRoles(skip = 0, limit = 20): Promise<any[]> {
  return request(`/admin/auth/roles?skip=${skip}&limit=${limit}`, {
    method: 'GET',
  });
}

/**
 * 创建角色
 */
export async function createRole(data: {
  name: string;
  code: string;
  description?: string;
}): Promise<any> {
  return request('/admin/auth/roles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 获取角色详情
 */
export async function getRole(roleId: number): Promise<any> {
  return request(`/admin/auth/roles/${roleId}`, {
    method: 'GET',
  });
}

/**
 * 更新角色
 */
export async function updateRole(roleId: number, data: {
  name?: string;
  description?: string;
  is_active?: boolean;
}): Promise<any> {
  return request(`/admin/auth/roles/${roleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 删除角色
 */
export async function deleteRole(roleId: number): Promise<void> {
  return request(`/admin/auth/roles/${roleId}`, {
    method: 'DELETE',
  });
}

/**
 * 获取角色的权限列表
 */
export async function getRolePermissions(roleId: number): Promise<any[]> {
  return request(`/admin/auth/roles/${roleId}/permissions`, {
    method: 'GET',
  });
}

/**
 * 为角色分配权限
 */
export async function assignPermissionsToRole(roleId: number, permissionIds: number[]): Promise<any> {
  return request(`/admin/auth/roles/${roleId}/permissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(permissionIds),
  });
}

/**
 * 从角色移除权限
 */
export async function removePermissionFromRole(roleId: number, permissionId: number): Promise<any> {
  return request(`/admin/auth/roles/${roleId}/permissions/${permissionId}`, {
    method: 'DELETE',
  });
}

// ==================== 分组管理 API ====================

/**
 * 获取分组列表
 */
export async function getGroups(skip = 0, limit = 20): Promise<any[]> {
  return request(`/admin/auth/groups?skip=${skip}&limit=${limit}`, {
    method: 'GET',
  });
}

/**
 * 创建分组
 */
export async function createGroup(data: {
  name: string;
  code: string;
  description?: string;
  parent_id?: number;
  tenant_id?: number;
}): Promise<any> {
  return request('/admin/auth/groups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 获取分组详情
 */
export async function getGroup(groupId: number): Promise<any> {
  return request(`/admin/auth/groups/${groupId}`, {
    method: 'GET',
  });
}

/**
 * 更新分组
 */
export async function updateGroup(groupId: number, data: {
  name?: string;
  description?: string;
  parent_id?: number;
  is_active?: boolean;
}): Promise<any> {
  return request(`/admin/auth/groups/${groupId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 删除分组
 */
export async function deleteGroup(groupId: number): Promise<void> {
  return request(`/admin/auth/groups/${groupId}`, {
    method: 'DELETE',
  });
}

/**
 * 获取分组的角色列表
 */
export async function getGroupRoles(groupId: number): Promise<any[]> {
  return request(`/admin/auth/groups/${groupId}/roles`, {
    method: 'GET',
  });
}

/**
 * 为分组分配角色
 */
export async function assignRolesToGroup(groupId: number, roleIds: number[]): Promise<any> {
  return request(`/admin/auth/groups/${groupId}/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(roleIds),
  });
}

/**
 * 从分组移除角色
 */
export async function removeRoleFromGroup(groupId: number, roleId: number): Promise<any> {
  return request(`/admin/auth/groups/${groupId}/roles/${roleId}`, {
    method: 'DELETE',
  });
}

// ==================== 权限管理 API ====================

/**
 * 获取权限列表
 */
export async function getPermissions(category?: string): Promise<any[]> {
  const url = category 
    ? `/admin/auth/permissions?category=${category}` 
    : '/admin/auth/permissions';
  return request(url, {
    method: 'GET',
  });
}

/**
 * 获取当前用户权限
 */
export async function getMyPermissions(): Promise<any[]> {
  return request('/admin/auth/my-permissions', {
    method: 'GET',
  });
}

// ==================== 用户-角色关联 API ====================

/**
 * 获取用户的角色列表
 */
export async function getUserRoles(userId: number): Promise<any[]> {
  return request(`/admin/auth/users/${userId}/roles`, {
    method: 'GET',
  });
}

/**
 * 为用户分配角色
 */
export async function assignRolesToUser(userId: number, roleIds: number[]): Promise<any> {
  return request(`/admin/auth/users/${userId}/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(roleIds),
  });
}

/**
 * 从用户移除角色
 */
export async function removeRoleFromUser(userId: number, roleId: number): Promise<any> {
  return request(`/admin/auth/users/${userId}/roles/${roleId}`, {
    method: 'DELETE',
  });
}

// ==================== 用户-分组关联 API ====================

/**
 * 获取用户的分组列表
 */
export async function getUserGroups(userId: number): Promise<any[]> {
  return request(`/admin/auth/users/${userId}/groups`, {
    method: 'GET',
  });
}

/**
 * 为用户分配分组
 */
export async function assignGroupsToUser(userId: number, groupIds: number[]): Promise<any> {
  return request(`/admin/auth/users/${userId}/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(groupIds),
  });
}

/**
 * 从用户移除分组
 */
export async function removeGroupFromUser(userId: number, groupId: number): Promise<any> {
  return request(`/admin/auth/users/${userId}/groups/${groupId}`, {
    method: 'DELETE',
  });
}

// ==================== 租户管理 API（仅超级管理员） ====================

export type Tenant = {
  id: number;
  name: string;
  code: string;
  description?: string;
  status: string;
  max_users: number;
  max_groups: number;
  max_roles: number;
  enabled_modules: string[];
  max_knowledge_bases: number;
  max_concurrent_chats: number;
  ragflow_api_key?: string;
  llm_config?: Record<string, any>;
  asr_config?: Record<string, any>;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  created_at: string;
  updated_at?: string;
  expires_at?: string;
};

/**
 * 获取租户列表（仅超级管理员）
 */
export async function getTenants(skip = 0, limit = 20): Promise<Tenant[]> {
  return request(`/admin/auth/tenants?skip=${skip}&limit=${limit}`, {
    method: 'GET',
  });
}

/**
 * 获取租户详情（仅超级管理员）
 */
export async function getTenant(tenantId: number): Promise<Tenant> {
  return request(`/admin/auth/tenants/${tenantId}`, {
    method: 'GET',
  });
}

/**
 * 创建租户（仅超级管理员）
 */
export async function createTenant(tenantData: {
  name: string;
  code: string;
  description?: string;
  max_users?: number;
  max_groups?: number;
  max_roles?: number;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  ragflow_api_key?: string;
  admin_username?: string;
  admin_password?: string;
  llm_config?: {
    provider: string;
    api_key?: string;
    base_url?: string;
    model?: string;
    temperature?: number;
    max_tokens?: number;
  };
  asr_config?: {
    provider: string;
    api_key?: string;
    base_url?: string;
    model?: string;
  };
}): Promise<Tenant> {
  const { admin_username, admin_password, ...tenantFields } = tenantData;
  
  const payload: any = { ...tenantFields };
  
  if (admin_username && admin_password) {
    payload.admin_username = admin_username;
    payload.admin_password = admin_password;
  }
  
  return request('/admin/auth/tenants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

/**
 * 更新租户（仅超级管理员）
 */
export async function updateTenant(tenantId: number, tenantData: Partial<Tenant>): Promise<Tenant> {
  return request(`/admin/auth/tenants/${tenantId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tenantData),
  });
}

/**
 * 删除租户（仅超级管理员）
 */
export async function deleteTenant(tenantId: number): Promise<any> {
  return request(`/admin/auth/tenants/${tenantId}`, {
    method: 'DELETE',
  });
}

/**
 * 更新租户模块配置（仅超级管理员）
 */
export async function updateTenantModules(
  tenantId: number, 
  data: { 
    modules: string[]; 
    max_knowledge_bases?: number; 
    max_concurrent_chats?: number; 
  }
): Promise<any> {
  return request(`/admin/auth/tenants/${tenantId}/modules`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

// ==================== 知识库管理 API ====================

export type KnowledgeBase = {
  id: number;
  name: string;
  description?: string;
  tenant_id: number;
  created_at: string;
};

/**
 * 获取知识库列表
 */
export async function getKnowledgeBases(): Promise<KnowledgeBase[]> {
  return request('/admin/auth/knowledge-bases', {
    method: 'GET',
  });
}

/**
 * 从 RAG Flow 同步知识库
 */
export async function syncKnowledgeBases(): Promise<KnowledgeBase[]> {
  return request('/admin/auth/knowledge-bases/sync', {
    method: 'POST',
  });
}

/**
 * 创建知识库记录
 */
export async function createKnowledgeBase(data: {
  name: string;
  ragflow_dataset_id: string;
  description?: string;
}): Promise<KnowledgeBase> {
  return request('/admin/auth/knowledge-bases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 获取知识库的角色列表
 */
export async function getKnowledgeBaseRoles(kbId: number): Promise<any[]> {
  return request(`/admin/auth/knowledge-bases/${kbId}/roles`, {
    method: 'GET',
  });
}

/**
 * 为知识库分配角色
 */
export async function assignRolesToKnowledgeBase(kbId: number, roleIds: number[]): Promise<any> {
  return request(`/admin/auth/knowledge-bases/${kbId}/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(roleIds),
  });
}

/**
 * 获取知识库的用户列表
 */
export async function getKnowledgeBaseUsers(kbId: number): Promise<any[]> {
  return request(`/admin/auth/knowledge-bases/${kbId}/users`, {
    method: 'GET',
  });
}

/**
 * 为知识库分配用户
 */
export async function assignUsersToKnowledgeBase(kbId: number, userIds: number[]): Promise<any> {
  return request(`/admin/auth/knowledge-bases/${kbId}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userIds),
  });
}

/**
 * 为用户分配知识库（直接授权）
 */
export async function assignKnowledgeBasesToUser(userId: number, kbIds: number[]): Promise<any> {
  return request(`/admin/auth/users/${userId}/knowledge-bases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(kbIds),
  });
}

/**
 * 从用户移除知识库权限
 */
export async function removeKnowledgeBaseFromUser(userId: number, kbId: number): Promise<any> {
  return request(`/admin/auth/users/${userId}/knowledge-bases/${kbId}`, {
    method: 'DELETE',
  });
}

/**
 * 获取用户的知识库列表
 */
export async function getUserKnowledgeBases(userId: number): Promise<KnowledgeBase[]> {
  return request(`/admin/auth/users/${userId}/knowledge-bases`, {
    method: 'GET',
  });
}

// ==================== 模型配置 API（仅超级管理员） ====================

export type ModelConfig = {
  id: string;
  name: string;
  type: "llm" | "asr";
  provider: string;
  api_key?: string;
  base_url?: string;
  model: string;
  temperature?: number;
  is_default: boolean;
  enabled: boolean;
};

/**
 * 获取模型配置列表（仅超级管理员）
 */
export async function getModelConfigs(): Promise<ModelConfig[]> {
  return request('/admin/auth/admin/models', {
    method: 'GET',
  });
}

/**
 * 创建模型配置（仅超级管理员）
 */
export async function createModelConfig(config: Omit<ModelConfig, "id">): Promise<ModelConfig> {
  return request('/admin/auth/admin/models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
}

/**
 * 更新模型配置（仅超级管理员）
 */
export async function updateModelConfig(configId: string, config: Partial<ModelConfig>): Promise<ModelConfig> {
  return request(`/admin/auth/admin/models/${configId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
}

/**
 * 删除模型配置（仅超级管理员）
 */
export async function deleteModelConfig(configId: string): Promise<any> {
  return request(`/admin/auth/admin/models/${configId}`, {
    method: 'DELETE',
  });
}

/**
 * 测试模型配置连接（仅超级管理员）
 */
export async function testModelConfig(configId: string): Promise<{ success: boolean; message?: string; error?: string }> {
  return request(`/admin/auth/admin/models/${configId}/test`, {
    method: 'POST',
  });
}

// ==================== 系统配置 API（仅超级管理员） ====================

/**
 * 获取系统配置（仅超级管理员）
 */
export async function getSystemConfig(): Promise<any> {
  return request('/admin/auth/admin/system-config', {
    method: 'GET',
  });
}

/**
 * 更新系统配置（仅超级管理员）
 */
export async function updateSystemConfig(config: any): Promise<any> {
  return request('/admin/auth/admin/system-config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
}

// ==================== 审计日志 API ====================

export type AuditAction = 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view' | 'export' | 'import';
export type AuditResource = 'user' | 'role' | 'group' | 'permission' | 'tenant' | 'knowledge_base' | 'system';

export interface AuditLog {
  id: number;
  user_id?: number;
  username?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  resource_name?: string;
  description?: string;
  ip_address?: string;
  created_at: string;
  tenant_id?: number;
}

export interface AuditLogQuery {
  skip?: number;
  limit?: number;
  action?: AuditAction;
  resource_type?: AuditResource;
  user_id?: number;
  start_date?: string;
  end_date?: string;
}

/**
 * 获取审计日志列表
 */
export async function getAuditLogs(query: AuditLogQuery = {}): Promise<{ total: number; items: AuditLog[] }> {
  const params = new URLSearchParams();
  if (query.skip !== undefined) params.append('skip', query.skip.toString());
  if (query.limit !== undefined) params.append('limit', query.limit.toString());
  if (query.action) params.append('action', query.action);
  if (query.resource_type) params.append('resource_type', query.resource_type);
  if (query.user_id) params.append('user_id', query.user_id.toString());
  if (query.start_date) params.append('start_date', query.start_date);
  if (query.end_date) params.append('end_date', query.end_date);
  
  return request(`/admin/auth/audit-logs?${params.toString()}`, {
    method: 'GET',
  });
}

/**
 * 获取审计日志详情
 */
export async function getAuditLogDetail(logId: number): Promise<AuditLog> {
  return request(`/admin/auth/audit-logs/${logId}`, {
    method: 'GET',
  });
}

/**
 * 创建审计日志（用于前端记录自定义操作）
 */
export async function createAuditLog(data: {
  action: AuditAction;
  resource_type: AuditResource;
  resource_id?: string;
  resource_name?: string;
  description?: string;
  old_values?: string;
  new_values?: string;
}): Promise<AuditLog> {
  return request('/admin/auth/audit-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * 获取审计日志统计
 */
export async function getAuditLogStats(days: number = 7): Promise<{
  total: number;
  action_stats: Record<string, number>;
  resource_stats: Record<string, number>;
  daily_stats: { date: string; count: number }[];
  period_days: number;
}> {
  return request(`/admin/auth/audit-logs/stats?days=${days}`, {
    method: 'GET',
  });
}

// ==================== 数据导入导出 API ====================

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

/**
 * 批量导入用户
 */
export async function importUsers(file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(`${API_BASE_URL}/admin/auth/users/import`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getAdminToken()}`,
    },
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '导入失败');
  }
  
  return response.json();
}

/**
 * 导出用户数据
 */
export function exportUsersUrl(): string {
  return `${API_BASE_URL}/admin/auth/users/export?format=csv`;
}

/**
 * 批量导入角色
 */
export async function importRoles(file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(`${API_BASE_URL}/admin/auth/roles/import`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getAdminToken()}`,
    },
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '导入失败');
  }
  
  return response.json();
}

/**
 * 导出角色数据
 */
export function exportRolesUrl(): string {
  return `${API_BASE_URL}/admin/auth/roles/export?format=csv`;
}

// ==================== 租户模块配置 API ====================

/**
 * 获取当前租户可用的智能体模块
 */
export async function getTenantModules(): Promise<{
  modules: string[];
  quotas: Record<string, number>;
}> {
  return request('/admin/auth/tenant/modules', {
    method: 'GET',
  });
}
