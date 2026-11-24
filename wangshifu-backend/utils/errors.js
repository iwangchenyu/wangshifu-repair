/**
 * 错误处理中间件
 * 捕获所有未处理的错误并返回统一格式
 */
const { error } = require('./response');

/**
 * 全局错误处理
 */
function globalErrorHandler(err, req, res, next) {
  const code = err.code || 9001;
  const message = err.message || '服务器内部错误';
  const httpStatus = err.httpStatus || (code === 0 ? 200 : 500);

  // 记录错误日志
  console.error(`[Error] ${req.method} ${req.path} | Code: ${code} | ${message}`);
  if (err.stack && process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // 防止重复发送响应
  if (res.headersSent) {
    return next(err);
  }

  res.status(httpStatus).json({
    code,
    message,
    data: null,
    timestamp: Math.floor(Date.now() / 1000)
  });
}

/**
 * 404处理
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    code: 404,
    message: `接口不存在: ${req.method} ${req.path}`,
    data: null,
    timestamp: Math.floor(Date.now() / 1000)
  });
}

/**
 * 请求参数验证错误处理
 */
function validationErrorHandler(errors) {
  const messages = errors.array().map(e => e.msg).join('; ');
  const err = new Error(messages);
  err.code = 9004;
  err.httpStatus = 422;
  return err;
}

module.exports = {
  globalErrorHandler,
  notFoundHandler,
  validationErrorHandler
};
