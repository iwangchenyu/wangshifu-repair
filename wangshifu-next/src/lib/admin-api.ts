import api from './api';
import { ApiResponse } from './api';

const adminApi = api;

// ===== Admin 登录 =====
export const adminLogin = (username: string, password: string) =>
  adminApi.post<ApiResponse<{ admin_id: number; token: string; admin_info: any }>>('/auth/admin/login', { username, password });

// ===== Dashboard =====
export interface DashboardData {
  today: {
    new_orders: number;
    completed_orders: number;
    revenue: number;
    new_users: number;
    active_masters: number;
    complaints: number;
  };
  week: { total_orders: number; revenue: number };
  month: { total_orders: number; revenue: number };
  charts: {
    orders_trend: { date: string; count: number }[];
    category_distribution: { category: string; count: number; percentage: number }[];
  };
}

export const getDashboard = () => adminApi.get<ApiResponse<DashboardData>>('/admin/dashboard');

// ===== 订单管理 =====
export interface AdminOrder {
  id: number;
  order_no: string;
  status: number;
  status_text: string;
  service_name: string;
  address: string;
  deposit_amount: number;
  total_amount: number;
  actual_amount: number;
  created_at: string;
  appointment_date: string;
  appointment_time: string;
  user_name: string;
  user_phone: string;
  master_name: string;
  master_phone: string;
}

export const getAdminOrders = (params?: { status?: number; keyword?: string; date_from?: string; date_to?: string; category_id?: number; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: AdminOrder[]; total: number; page: number; page_size: number }>>('/admin/orders', { params });

export const getAdminOrderDetail = (orderId: number) => adminApi.get<ApiResponse<any>>(`/admin/orders/${orderId}`);

export const assignOrder = (orderId: number, data: { master_id: number; remark?: string }) =>
  adminApi.post<ApiResponse<any>>(`/admin/orders/${orderId}/assign`, data);

export const exportOrders = (params?: { status?: number; date_from?: string; date_to?: string; format?: string }) =>
  adminApi.get('/admin/orders/export', { params, responseType: 'blob' });

// ===== 师傅管理 =====
export interface AdminMaster {
  id: number;
  phone: string;
  real_name: string;
  name: string;
  avatar: string;
  level: number;
  level_name: string;
  status: number;
  rating: number;
  total_orders: number;
  total_income: number;
  balance: number;
  home_address: string;
  service_area: number;
  is_working: number;
  created_at: string;
  verified_at: string;
}

export const getAdminMasters = (params?: { status?: number; level?: number; keyword?: string; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: AdminMaster[]; total: number; page: number; page_size: number }>>('/admin/masters', { params });

export const getAdminMasterDetail = (masterId: number) => adminApi.get<ApiResponse<any>>(`/admin/masters/${masterId}`);

export const auditMaster = (masterId: number, data: { action: 'approve' | 'reject'; level?: number; remark?: string }) =>
  adminApi.post<ApiResponse<any>>(`/admin/masters/${masterId}/audit`, data);

export const updateMasterStatus = (masterId: number, data: { status: number; reason?: string }) =>
  adminApi.put<ApiResponse<any>>(`/admin/masters/${masterId}/status`, data);

export const getMasterLocations = () => adminApi.get<ApiResponse<{ list: any[] }>>('/admin/masters/locations');

// ===== 用户管理 =====
export interface AdminUser {
  id: number;
  phone: string;
  nickname: string;
  avatar: string;
  gender: number;
  status: number;
  total_orders: number;
  total_spent: number;
  credit_score: number;
  created_at: string;
}

export const getAdminUsers = (params?: { keyword?: string; status?: number; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: AdminUser[]; total: number; page: number; page_size: number }>>('/admin/users', { params });

export const getAdminUserDetail = (userId: number) => adminApi.get<ApiResponse<any>>(`/admin/users/${userId}`);

export const updateUserStatus = (userId: number, data: { status: number; reason?: string }) =>
  adminApi.put<ApiResponse<any>>(`/admin/users/${userId}/status`, data);

// ===== 财务管理 =====
export interface FinanceOverview {
  period: string;
  total_revenue: number;
  platform_commission: number;
  master_payout: number;
  refunds: number;
  net_profit: number;
}

export const getFinanceOverview = (period?: string) =>
  adminApi.get<ApiResponse<FinanceOverview>>('/admin/finance/overview', { params: period ? { period } : undefined });

export const getTransactions = (params?: { type?: number; date_from?: string; date_to?: string; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; page: number; page_size: number }>>('/admin/finance/transactions', { params });

export const getWithdrawals = (status?: string, page?: number, page_size?: number) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; page: number; page_size: number }>>('/admin/finance/withdrawals', { params: { status, page, page_size } });

export const auditWithdrawal = (id: number, data: { action: 'approve' | 'reject'; remark?: string }) =>
  adminApi.post<ApiResponse<any>>(`/admin/finance/withdrawals/${id}/audit`, data);

// ===== 报价监控 =====
export const getQuoteMonitor = (params?: { status?: number; date_from?: string; date_to?: string; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; stats: any }>>('/admin/quote-monitor', { params });

// ===== 保修管理 =====
export const getWarranties = (params?: { status?: number; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; page: number; page_size: number }>>('/admin/warranties', { params });

// ===== 投诉管理 =====
export const getComplaints = (params?: { status?: number; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; page: number; page_size: number }>>('/admin/complaints', { params });

export const handleComplaint = (id: number, data: { result: string; status: number }) =>
  adminApi.post<ApiResponse<any>>(`/admin/complaints/${id}/handle`, data);

// ===== 优惠券管理 =====
export const getAdminCoupons = () => adminApi.get<ApiResponse<{ list: any[] }>>('/admin/coupons');

export const createAdminCoupon = (data: any) => adminApi.post<ApiResponse<{ coupon_id: number }>>('/admin/coupons', data);

export const updateAdminCoupon = (id: number, data: any) => adminApi.put<ApiResponse<any>>(`/admin/coupons/${id}`, data);

export const deleteAdminCoupon = (id: number) => adminApi.delete<ApiResponse<any>>(`/admin/coupons/${id}`);

// ===== 配件管理 =====
export const getAdminParts = () => adminApi.get<ApiResponse<{ list: any[] }>>('/admin/parts');

export const createAdminPart = (data: any) => adminApi.post<ApiResponse<{ part_id: number }>>('/admin/parts', data);

export const updateAdminPart = (id: number, data: any) => adminApi.put<ApiResponse<any>>(`/admin/parts/${id}`, data);

export const deleteAdminPart = (id: number) => adminApi.delete<ApiResponse<any>>(`/admin/parts/${id}`);

// ===== 权限管理 =====
export const getRoles = () => adminApi.get<ApiResponse<{ list: any[] }>>('/admin/roles');

export const getAdmins = () => adminApi.get<ApiResponse<{ list: any[] }>>('/admin/admins');

export const createAdmin = (data: any) => adminApi.post<ApiResponse<{ admin_id: number }>>('/admin/admins', data);

export const updateAdminStatus = (id: number, data: any) => adminApi.put<ApiResponse<any>>(`/admin/admins/${id}/status`, data);

// ===== 操作日志 =====
export const getAdminLogs = (params?: { admin_id?: number; action?: string; date_from?: string; date_to?: string; page?: number; page_size?: number }) =>
  adminApi.get<ApiResponse<{ list: any[]; total: number; page: number; page_size: number }>>('/admin/logs', { params });

// ===== 系统设置 =====
export const getSettings = () => adminApi.get<ApiResponse<Record<string, string>>>('/admin/settings');

export const updateSettings = (data: Record<string, string>) => adminApi.put<ApiResponse<any>>('/admin/settings', data);

// ===== 数据导出 =====
export const exportData = (type: string, data: any) =>
  adminApi.post('/admin/export', { type, ...data }, { responseType: 'blob' });
