'use client';

import { useState } from 'react';

interface ErrorFallbackProps {
  error: Error;
  reset: () => void;
}

export default function ErrorFallback({ error, reset }: ErrorFallbackProps) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div className="flex items-center justify-center min-h-[300px] p-4">
      <div className="text-center max-w-md">
        <div className="text-5xl mb-4">😵</div>
        <h2 className="text-lg font-bold text-text-primary mb-2">页面出错了</h2>
        <p className="text-text-muted text-sm mb-4">
          {error.message || '加载页面时发生错误，请稍后重试'}
        </p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={reset}
            className="btn-primary"
          >
            重新加载
          </button>
          <button
            onClick={() => setShowDetail(!showDetail)}
            className="px-4 py-2 text-sm text-text-muted border border-border rounded-lg"
          >
            {showDetail ? '隐藏详情' : '查看详情'}
          </button>
        </div>
        {showDetail && (
          <pre className="mt-4 p-3 bg-bg rounded-lg text-xs text-left overflow-auto max-h-40 text-red-600">
            {error.stack}
          </pre>
        )}
      </div>
    </div>
  );
}
