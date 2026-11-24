# Dockerfile - 王师傅维修平台静态站点
# 基于 Nginx Alpine 轻量镜像

FROM nginx:alpine

LABEL maintainer="西安王师傅装修工程有限公司"
LABEL version="1.0"
LABEL description="王师傅维修平台 - 西安上门维修服务静态站点"

# 复制所有静态文件到 Nginx 根目录
COPY . /usr/share/nginx/html/

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 暴露 80 端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/index.html || exit 1

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
