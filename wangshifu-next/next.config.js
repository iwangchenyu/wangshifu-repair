const nextConfig = {
  output: 'export',
  distDir: 'dist',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // 静态导出时禁用服务器端API调用
  // 客户端通过 useEffect 调用API
};

module.exports = nextConfig;
