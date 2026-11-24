import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

// 同源相对路径：静态站点与 API 同域部署时天然可用，构建产物不再绑定某个域名。
// 需要指向独立后端时，用 NEXT_PUBLIC_API_BASE 在构建期覆盖。
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api/v1';

const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器：自动携带 JWT Token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器：统一错误处理
api.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError<{ code?: number; message?: string }>) => {
    if (error.response) {
      const { status, data } = error.response;
      const msg = data?.message || `请求失败 (${status})`;

      // Token 过期或无效
      if (status === 401 || data?.code === 1006 || data?.code === 1008) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
          localStorage.removeItem('userInfo');
          window.location.href = '/login/';
        }
        return Promise.reject(new Error('登录已过期，请重新登录'));
      }

      return Promise.reject(new Error(msg));
    }
    if (error.request) {
      return Promise.reject(new Error('网络连接失败，请检查网络'));
    }
    return Promise.reject(new Error('请求发生错误'));
  }
);

export default api;

// ===== API 封装 =====

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
}

export interface Service {
  id: number;
  category_id: number;
  name: string;
  desc: string;
  base_price: number;
  price_unit: string;
}

export interface Master {
  id: number;
  real_name: string;
  avatar: string;
  level: number;
  rating: number;
  total_orders: number;
  home_address: string;
  home_lat: number | null;
  home_lng: number | null;
  today_lat: number | null;
  today_lng: number | null;
  service_area: number;
  is_working: number;
  distance?: string;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 首页 API
export const getCategories = () => api.get<ApiResponse<Category[]>>('/common/categories');
export const getServices = (categoryId?: number) =>
  api.get<ApiResponse<Service[]>>('/common/services', { params: categoryId ? { category_id: categoryId } : undefined });
export const getNearbyMasters = (lat: number, lng: number, radius = 5) =>
  api.get<ApiResponse<Master[]>>('/common/nearby-masters', { params: { lat, lng, radius } });

// 认证 API
export const login = (phone: string, password: string, role = 'user') =>
  api.post<ApiResponse<{ user_id: number; token: string; user_info: any }>>('/auth/login', { phone, password, role });

export const wechatLogin = (code: string, phone?: string) =>
  api.post<ApiResponse<{ user_id: number; token: string; user_info: any; is_new_user: boolean }>>('/auth/wechat-login', { code, phone });

// ===== 订单接口 =====

export interface Order {
  id: number;
  order_no: string;
  status: number;
  service_name: string;
  address: string;
  appointment_date: string;
  appointment_time: string;
  deposit_amount: number;
  actual_amount: number;
  total_amount: number;
  master_id: number | null;
  master_name?: string;
  master_phone?: string;
  master_rating?: number;
  problem_desc?: string;
  created_at: string;
  transaction_id?: string;
  pay_time?: string;
  quote_amount?: number;
  material_cost?: number;
  balance_amount?: number;
}

export const getUserOrders = (status?: number, page = 1, pageSize = 20) =>
  api.get<ApiResponse<{ list: Order[]; total: number; page: number; page_size: number }>>('/user/orders', {
    params: status !== undefined ? { status, page, page_size: pageSize } : { page, page_size: pageSize },
  });

export const getOrderDetail = (id: number) =>
  api.get<ApiResponse<Order>>(`/user/orders/${id}`);

export const createOrder = (data: {
  category_id: number;
  service_id?: number;
  service_name: string;
  address: string;
  lat?: number;
  lng?: number;
  contact_name: string;
  contact_phone: string;
  appointment_date: string;
  appointment_time: string;
  problem_desc?: string;
  problem_images?: string[];
  coupon_id?: number;
}) => api.post<ApiResponse<{ order_id: number; order_no: string }>>('/user/orders', data);

export const confirmQuote = (orderId: number) =>
  api.post<ApiResponse<any>>(`/user/orders/${orderId}/confirm-quote`);

export const createReview = (orderId: number, data: { score: number; content: string; images?: string[] }) =>
  api.post<ApiResponse<any>>(`/user/orders/${orderId}/review`, data);

// ===== 支付接口 =====

export interface PayOrderResponse {
  prepay_id: string;
  appId: string;
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: string;
  paySign: string;
}

export const createUnifiedOrder = (data: { order_id: number; total_fee: number; openid?: string; trade_type?: string }) =>
  api.post<ApiResponse<PayOrderResponse>>('/pay/unified-order', data);

export const payDeposit = (orderId: number, openid?: string) =>
  api.post<ApiResponse<PayOrderResponse>>(`/pay/orders/${orderId}/pay-deposit`, { openid });

export const payBalance = (orderId: number, openid?: string) =>
  api.post<ApiResponse<PayOrderResponse>>(`/pay/orders/${orderId}/pay-balance`, { openid });

export const getPayStatus = (orderId: number) =>
  api.get<ApiResponse<{ order_id: number; status: number; pay_status: string; transaction_id: string | null; pay_time: string | null; pay_method: string | null }>>(`/pay/orders/${orderId}/status`);

// ===== 地址簿接口 =====

export interface Address {
  id: number;
  contact_name: string;
  contact_phone: string;
  address: string;
  lat: number | null;
  lng: number | null;
  is_default: number;
  tag: string;
}

export const getAddresses = () => api.get<ApiResponse<Address[]>>('/user/addresses');
export const createAddress = (data: Omit<Address, 'id' | 'lat' | 'lng'> & { lat?: number; lng?: number }) => api.post<ApiResponse<{ id: number }>>('/user/addresses', data);
export const updateAddress = (id: number, data: Partial<Address>) => api.put<ApiResponse<any>>(`/user/addresses/${id}`, data);
export const deleteAddress = (id: number) => api.delete<ApiResponse<any>>(`/user/addresses/${id}`);
export const setDefaultAddress = (id: number) => api.post<ApiResponse<any>>(`/user/addresses/${id}/default`);

// ===== 优惠券接口 =====

export interface Coupon {
  id: number;
  code: string;
  name: string;
  type: number;
  min_amount: number;
  discount_amount: number;
  discount_rate: number;
  start_date: string;
  end_date: string;
  is_active: number;
}

export interface UserCoupon {
  id: number;
  coupon_id: number;
  name: string;
  code: string;
  discount_amount: number;
  min_amount: number;
  status: number;
  expire_at: string;
}

export const getCoupons = () => api.get<ApiResponse<Coupon[]>>('/common/coupons');
export const getUserCoupons = (status?: number) => api.get<ApiResponse<UserCoupon[]>>('/user/coupons', { params: status !== undefined ? { status } : undefined });
export const claimCoupon = (couponId: number) => api.post<ApiResponse<any>>(`/user/coupons/${couponId}/claim`);


