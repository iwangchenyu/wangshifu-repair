export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
  }
};

export const getToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

export const removeToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    localStorage.removeItem('adminInfo');
  }
};

export const setUserInfo = (info: any) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('userInfo', JSON.stringify(info));
  }
};

export const getUserInfo = (): any | null => {
  if (typeof window !== 'undefined') {
    const info = localStorage.getItem('userInfo');
    return info ? JSON.parse(info) : null;
  }
  return null;
};

export const setAdminInfo = (info: any) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('adminInfo', JSON.stringify(info));
  }
};

export const getAdminInfo = (): any | null => {
  if (typeof window !== 'undefined') {
    const info = localStorage.getItem('adminInfo');
    return info ? JSON.parse(info) : null;
  }
  return null;
};

export const isLoggedIn = (): boolean => {
  return !!getToken();
};

export const isAdminLoggedIn = (): boolean => {
  return !!getToken() && !!getAdminInfo();
};
