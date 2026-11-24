'use client';

/**
 * 轻量命令式提示：替代原生 alert，支持堆叠与自动消失。
 * 用法：import { toast } from '@/components/Toast'; toast('保存成功', 'success');
 */
type ToastType = 'info' | 'success' | 'error';

function ensureContainer(): HTMLElement {
  let el = document.getElementById('app-toast-container');
  if (!el) {
    el = document.createElement('div');
    el.id = 'app-toast-container';
    el.className = 'app-toast-container';
    document.body.appendChild(el);
  }
  return el;
}

export function toast(message: string, type: ToastType = 'info', duration = 2600) {
  if (typeof document === 'undefined' || !message) return;
  const container = ensureContainer();
  const item = document.createElement('div');
  item.className = `app-toast app-toast-${type}`;
  item.setAttribute('role', type === 'error' ? 'alert' : 'status');
  item.textContent = message;
  container.appendChild(item);
  window.setTimeout(() => {
    item.classList.add('app-toast-out');
    window.setTimeout(() => item.remove(), 200);
  }, duration);
}

export default toast;
