/**
 * 统一响应工具
 * 所有API返回统一格式
 */

/**
 * 成功响应
 */
function success(data = null, message = 'success') {
  return {
    code: 0,
    message,
    data,
    timestamp: Math.floor(Date.now() / 1000)
  };
}

/**
 * 分页成功响应
 */
function paginate(data, message = 'success') {
  return {
    code: 0,
    message,
    data,
    timestamp: Math.floor(Date.now() / 1000)
  };
}

/**
 * 错误响应
 */
function error(code, message, httpStatus = 400) {
  const err = new Error(message);
  err.code = code;
  err.httpStatus = httpStatus;
  return err;
}

/**
 * 业务错误码定义
 */
const ERROR_CODES = {
  // 认证相关 1000-1099
  PHONE_REGISTERED: { code: 1001, message: '手机号已注册', httpStatus: 409 },
  SMS_CODE_ERROR: { code: 1002, message: '验证码错误', httpStatus: 422 },
  SMS_CODE_EXPIRED: { code: 1003, message: '验证码已过期', httpStatus: 422 },
  LOGIN_FAILED: { code: 1004, message: '账号或密码错误', httpStatus: 401 },
  ACCOUNT_DISABLED: { code: 1005, message: '账号已禁用', httpStatus: 403 },
  TOKEN_EXPIRED: { code: 1006, message: 'Token已过期', httpStatus: 401 },
  NO_PERMISSION: { code: 1007, message: '无操作权限', httpStatus: 403 },
  INVALID_TOKEN: { code: 1008, message: 'Token无效', httpStatus: 401 },

  // 服务品类 2000-2099
  CATEGORY_NOT_FOUND: { code: 2001, message: '服务品类不存在', httpStatus: 404 },
  NO_AVAILABLE_MASTERS: { code: 2002, message: '该品类暂无可用师傅', httpStatus: 404 },

  // 订单相关 3000-3099
  ORDER_NOT_FOUND: { code: 3001, message: '订单不存在', httpStatus: 404 },
  ORDER_STATUS_INVALID: { code: 3002, message: '订单状态不允许此操作', httpStatus: 409 },
  TIME_SLOT_UNAVAILABLE: { code: 3003, message: '该时段师傅已被预约', httpStatus: 409 },
  QUOTE_NOT_FOUND: { code: 3004, message: '报价不存在或已失效', httpStatus: 404 },
  OUT_OF_SERVICE_RANGE: { code: 3005, message: '超出服务范围', httpStatus: 422 },
  DEPOSIT_NOT_PAID: { code: 3006, message: '定金未支付', httpStatus: 422 },
  REMAINING_NOT_PAID: { code: 3007, message: '尾款未支付', httpStatus: 422 },
  CANCEL_TIME_EXPIRED: { code: 3008, message: '已超出取消时限', httpStatus: 409 },
  ORDER_ALREADY_ACCEPTED: { code: 3009, message: '订单已被其他师傅接单', httpStatus: 409 },

  // 师傅相关 4000-4099
  MASTER_REGISTRATION_EXISTS: { code: 4001, message: '师傅入驻申请已存在', httpStatus: 409 },
  MASTER_NOT_VERIFIED: { code: 4002, message: '师傅资质审核未通过', httpStatus: 403 },
  MASTER_NOT_AVAILABLE: { code: 4003, message: '师傅当前不可接单', httpStatus: 409 },
  INSUFFICIENT_INVENTORY: { code: 4004, message: '库存不足', httpStatus: 422 },

  // 优惠券 5000-5099
  COUPON_CLAIMED: { code: 5001, message: '优惠券已领取', httpStatus: 409 },
  COUPON_EXPIRED: { code: 5002, message: '优惠券已过期', httpStatus: 409 },
  COUPON_NOT_APPLICABLE: { code: 5003, message: '不满足使用条件', httpStatus: 422 },

  // 财务相关 6000-6099
  INSUFFICIENT_BALANCE: { code: 6001, message: '余额不足', httpStatus: 422 },
  WITHDRAW_PROCESSING: { code: 6002, message: '提现申请处理中', httpStatus: 409 },

  // 文件上传 7000-7099
  FILE_TYPE_NOT_ALLOWED: { code: 7001, message: '文件类型不允许', httpStatus: 422 },
  FILE_SIZE_EXCEEDED: { code: 7002, message: '文件大小超限', httpStatus: 422 },

  // 投诉 8000-8099
  COMPLAINT_NOT_FOUND: { code: 8001, message: '投诉不存在', httpStatus: 404 },

  // 系统 9000-9099
  SYSTEM_BUSY: { code: 9001, message: '系统繁忙，请稍后重试', httpStatus: 500 },
  THIRD_PARTY_ERROR: { code: 9002, message: '第三方服务异常', httpStatus: 502 },
  EXPORT_IN_PROGRESS: { code: 9003, message: '数据导出任务进行中', httpStatus: 409 },
  PARAM_ERROR: { code: 9004, message: '参数错误', httpStatus: 400 }
};

/**
 * 根据错误码创建错误
 */
function throwError(errorKey, customMessage = null) {
  const err = ERROR_CODES[errorKey];
  if (!err) {
    return error(9999, customMessage || '未知错误', 500);
  }
  return error(err.code, customMessage || err.message, err.httpStatus);
}

module.exports = {
  success,
  paginate,
  error,
  throwError,
  ERROR_CODES
};
