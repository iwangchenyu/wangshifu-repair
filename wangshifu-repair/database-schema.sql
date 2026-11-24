-- ============================================
-- 王师傅维修平台 - MySQL 数据库设计 V1.0
-- 西安王师傅装修工程有限公司
-- 61页原型对应后端数据模型
-- 2026-09-06
-- ============================================

CREATE DATABASE IF NOT EXISTS wangshifu_repair CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE wangshifu_repair;

-- --------------------------------------------
-- 1. 用户表 (C端客户)
-- --------------------------------------------
CREATE TABLE users (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    phone           VARCHAR(20) NOT NULL COMMENT '手机号，登录账号',
    password_hash   VARCHAR(255) NOT NULL COMMENT '密码哈希',
    nickname        VARCHAR(50) DEFAULT '' COMMENT '昵称',
    avatar          VARCHAR(255) DEFAULT '' COMMENT '头像URL',
    email           VARCHAR(100) DEFAULT '' COMMENT '邮箱',
    gender          TINYINT DEFAULT 0 COMMENT '0未知 1男 2女',
    status          TINYINT DEFAULT 1 COMMENT '0禁用 1正常',
    vip_level       TINYINT DEFAULT 0 COMMENT '0普通 1银牌 2金牌',
    total_orders    INT UNSIGNED DEFAULT 0 COMMENT '累计订单数',
    total_spent     DECIMAL(10,2) DEFAULT 0.00 COMMENT '累计消费',
    credit_score    INT DEFAULT 100 COMMENT '信用分',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login_at   TIMESTAMP NULL,
    deleted_at      TIMESTAMP NULL,
    UNIQUE KEY uk_phone (phone),
    KEY idx_status (status),
    KEY idx_created (created_at)
) ENGINE=InnoDB COMMENT='C端用户表';

-- --------------------------------------------
-- 2. 师傅表 (服务提供者)
-- --------------------------------------------
CREATE TABLE masters (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    phone               VARCHAR(20) NOT NULL COMMENT '手机号',
    password_hash       VARCHAR(255) NOT NULL COMMENT '密码',
    real_name           VARCHAR(50) NOT NULL COMMENT '真实姓名',
    id_card             VARCHAR(18) DEFAULT '' COMMENT '身份证号（加密存储）',
    avatar              VARCHAR(255) DEFAULT '' COMMENT '头像',
    level               TINYINT DEFAULT 1 COMMENT '1认证 2铜牌 3银牌 4金牌',
    status              TINYINT DEFAULT 0 COMMENT '0待审核 1在职 2休息中 3停用',
    rating              DECIMAL(2,1) DEFAULT 5.0 COMMENT '评分 1.0-5.0',
    total_orders        INT UNSIGNED DEFAULT 0 COMMENT '累计接单数',
    monthly_orders      INT UNSIGNED DEFAULT 0 COMMENT '本月接单数',
    total_income        DECIMAL(12,2) DEFAULT 0.00 COMMENT '累计收入',
    balance             DECIMAL(12,2) DEFAULT 0.00 COMMENT '账户余额',
    commission_rate     DECIMAL(4,2) DEFAULT 0.10 COMMENT '平台抽佣比例 10%',
    home_address        VARCHAR(255) DEFAULT '' COMMENT '常驻地址',
    home_lat            DECIMAL(10,8) DEFAULT NULL COMMENT '常驻纬度',
    home_lng            DECIMAL(11,8) DEFAULT NULL COMMENT '常驻经度',
    today_lat           DECIMAL(10,8) DEFAULT NULL COMMENT '当天位置纬度',
    today_lng           DECIMAL(11,8) DEFAULT NULL COMMENT '当天位置经度',
    today_loc_updated   TIMESTAMP NULL COMMENT '当天位置更新时间',
    service_area        INT DEFAULT 5 COMMENT '服务半径km',
    work_start          TIME DEFAULT '08:00' COMMENT '工作时间起',
    work_end            TIME DEFAULT '22:00' COMMENT '工作时间止',
    is_working          TINYINT DEFAULT 0 COMMENT '0休息 1工作中',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    verified_at         TIMESTAMP NULL COMMENT '审核通过时间',
    deleted_at          TIMESTAMP NULL,
    UNIQUE KEY uk_master_phone (phone),
    KEY idx_master_status (status, is_working),
    KEY idx_master_level (level),
    KEY idx_master_location (home_lat, home_lng),
    KEY idx_today_loc (today_lat, today_lng)
) ENGINE=InnoDB COMMENT='师傅表';

-- --------------------------------------------
-- 3. 师傅技能认证表
-- --------------------------------------------
CREATE TABLE master_skills (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    master_id   BIGINT UNSIGNED NOT NULL COMMENT '师傅ID',
    category_id INT UNSIGNED NOT NULL COMMENT '品类ID',
    skill_name  VARCHAR(50) NOT NULL COMMENT '技能名称',
    is_verified TINYINT DEFAULT 0 COMMENT '0未认证 1已认证',
    verified_at TIMESTAMP NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_master_skill (master_id, category_id, skill_name),
    KEY idx_master_skills (master_id)
) ENGINE=InnoDB COMMENT='师傅技能认证表';

-- --------------------------------------------
-- 4. 服务品类表 (9大品类)
-- --------------------------------------------
CREATE TABLE categories (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(50) NOT NULL COMMENT '品类名称',
    icon            VARCHAR(50) DEFAULT '' COMMENT '图标emoji',
    color           VARCHAR(20) DEFAULT '#1677ff' COMMENT '主题色',
    sort_order      INT DEFAULT 0 COMMENT '排序',
    is_active       TINYINT DEFAULT 1 COMMENT '0下架 1上架',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_sort (sort_order)
) ENGINE=InnoDB COMMENT='服务品类表';

INSERT INTO categories (name, icon, color, sort_order) VALUES
('水电维修', '💧', '#1677ff', 1),
('管道疏通', '🚿', '#4096ff', 2),
('卫浴洁具', '🛁', '#52c41a', 3),
('防水补漏', '🌧️', '#faad14', 4),
('门窗维修', '🚪', '#ff8c00', 5),
('墙面地面', '🏠', '#ff6b35', 6),
('吊顶维修', '🏗️', '#722ed1', 7),
('家具维修', '🪑', '#eb2f96', 8),
('安装服务', '🔧', '#13c2c2', 9);

-- --------------------------------------------
-- 5. 服务子项目表 (50+项目)
-- --------------------------------------------
CREATE TABLE services (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id     INT UNSIGNED NOT NULL COMMENT '所属品类',
    name            VARCHAR(100) NOT NULL COMMENT '项目名称',
    desc            VARCHAR(255) DEFAULT '' COMMENT '项目描述',
    base_price      DECIMAL(8,2) DEFAULT 0.00 COMMENT '基础参考价',
    price_unit      VARCHAR(20) DEFAULT '次' COMMENT '计价单位',
    is_active       TINYINT DEFAULT 1,
    sort_order      INT DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_category (category_id),
    KEY idx_active (is_active)
) ENGINE=InnoDB COMMENT='服务子项目表';

-- --------------------------------------------
-- 6. 订单表 (核心)
-- --------------------------------------------
CREATE TABLE orders (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_no            VARCHAR(20) NOT NULL COMMENT '订单号 WSF+YYYYMMDD+序号',
    user_id             BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
    master_id           BIGINT UNSIGNED DEFAULT NULL COMMENT '分配师傅ID',
    category_id         INT UNSIGNED NOT NULL COMMENT '服务品类',
    service_id          INT UNSIGNED DEFAULT NULL COMMENT '具体项目',
    service_name        VARCHAR(100) NOT NULL COMMENT '服务项目名称',
    status              TINYINT DEFAULT 10 COMMENT '10待接单 20已接单 30已签到 40待报价 50已报价 60施工中 70待验收 80已完成 90已取消 100已退款',
    address             VARCHAR(255) NOT NULL COMMENT '服务地址',
    lat                 DECIMAL(10,8) DEFAULT NULL COMMENT '地址纬度',
    lng                 DECIMAL(11,8) DEFAULT NULL COMMENT '地址经度',
    contact_name        VARCHAR(50) DEFAULT '' COMMENT '联系人',
    contact_phone       VARCHAR(20) DEFAULT '' COMMENT '联系电话',
    appointment_date    DATE NOT NULL COMMENT '预约日期',
    appointment_time    VARCHAR(50) NOT NULL COMMENT '预约时段',
    problem_desc        TEXT COMMENT '问题描述',
    problem_images      JSON COMMENT '问题图片数组 [url1, url2]',
    deposit_amount      DECIMAL(8,2) DEFAULT 30.00 COMMENT '定金',
    labor_amount        DECIMAL(8,2) DEFAULT 0.00 COMMENT '人工费',
    material_amount     DECIMAL(8,2) DEFAULT 0.00 COMMENT '配件费',
    total_amount        DECIMAL(8,2) DEFAULT 0.00 COMMENT '订单总额',
    coupon_amount       DECIMAL(8,2) DEFAULT 0.00 COMMENT '优惠金额',
    actual_amount       DECIMAL(8,2) DEFAULT 0.00 COMMENT '实付金额',
    platform_commission DECIMAL(8,2) DEFAULT 0.00 COMMENT '平台抽佣',
    master_income       DECIMAL(8,2) DEFAULT 0.00 COMMENT '师傅收入',
    quote_status        TINYINT DEFAULT 0 COMMENT '0未报价 1已报价 2已同意 3已拒绝',
    quote_time          TIMESTAMP NULL COMMENT '报价时间',
    quote_confirmed_at  TIMESTAMP NULL COMMENT '用户确认报价时间',
    checkin_at          TIMESTAMP NULL COMMENT '师傅签到时间',
    checkout_at       TIMESTAMP NULL COMMENT '完工时间',
    completed_at        TIMESTAMP NULL COMMENT '订单完成时间',
    review_status       TINYINT DEFAULT 0 COMMENT '0未评价 1已评价',
    review_score        TINYINT DEFAULT 0 COMMENT '评分',
    review_content      VARCHAR(500) DEFAULT '' COMMENT '评价内容',
    review_images       JSON COMMENT '评价图片',
    warranty_status     TINYINT DEFAULT 0 COMMENT '0无保修 1保修中 2保修过期',
    warranty_end        DATE DEFAULT NULL COMMENT '保修到期日',
    refund_status       TINYINT DEFAULT 0 COMMENT '0无退款 1申请中 2已退款',
    refund_amount       DECIMAL(8,2) DEFAULT 0.00,
    refund_reason       VARCHAR(255) DEFAULT '',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMP NULL,
    UNIQUE KEY uk_order_no (order_no),
    KEY idx_user_orders (user_id, status),
    KEY idx_master_orders (master_id, status),
    KEY idx_order_status (status),
    KEY idx_created (created_at),
    KEY idx_appointment (appointment_date)
) ENGINE=InnoDB COMMENT='订单表';

-- --------------------------------------------
-- 7. 订单流程日志表
-- --------------------------------------------
CREATE TABLE order_logs (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT UNSIGNED NOT NULL,
    action      VARCHAR(50) NOT NULL COMMENT '操作类型',
    actor_type  TINYINT NOT NULL COMMENT '1用户 2师傅 3系统 4客服',
    actor_id    BIGINT UNSIGNED DEFAULT 0,
    old_status  TINYINT DEFAULT NULL,
    new_status  TINYINT DEFAULT NULL,
    remark      VARCHAR(500) DEFAULT '' COMMENT '备注',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_order_logs (order_id, created_at)
) ENGINE=InnoDB COMMENT='订单流程日志';

-- --------------------------------------------
-- 8. 报价记录表
-- --------------------------------------------
CREATE TABLE quotes (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id        BIGINT UNSIGNED NOT NULL,
    master_id       BIGINT UNSIGNED NOT NULL,
    labor_amount    DECIMAL(8,2) NOT NULL COMMENT '人工费',
    material_amount DECIMAL(8,2) NOT NULL COMMENT '配件费',
    total_amount    DECIMAL(8,2) NOT NULL COMMENT '合计',
    description     TEXT COMMENT '报价说明',
    images          JSON COMMENT '诊断图片',
    status          TINYINT DEFAULT 0 COMMENT '0待确认 1已同意 2已拒绝',
    user_confirmed_at TIMESTAMP NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_order_quote (order_id)
) ENGINE=InnoDB COMMENT='报价记录表';

-- --------------------------------------------
-- 9. 配件表
-- --------------------------------------------
CREATE TABLE parts (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL COMMENT '配件名称',
    category_id     INT UNSIGNED DEFAULT NULL COMMENT '适用品类',
    spec            VARCHAR(100) DEFAULT '' COMMENT '规格型号',
    unit_price      DECIMAL(8,2) DEFAULT 0.00 COMMENT '单价',
    supplier        VARCHAR(100) DEFAULT '' COMMENT '供应商',
    is_active       TINYINT DEFAULT 1,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='配件表';

-- --------------------------------------------
-- 10. 师傅配件库存表
-- --------------------------------------------
CREATE TABLE master_parts (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    master_id   BIGINT UNSIGNED NOT NULL,
    part_id     INT UNSIGNED NOT NULL,
    quantity    INT UNSIGNED DEFAULT 0 COMMENT '库存数量',
    min_alert   INT UNSIGNED DEFAULT 5 COMMENT '最低预警数',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_master_part (master_id, part_id)
) ENGINE=InnoDB COMMENT='师傅配件库存';

-- --------------------------------------------
-- 11. 优惠券表
-- --------------------------------------------
CREATE TABLE coupons (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(20) NOT NULL COMMENT '券码',
    name            VARCHAR(100) NOT NULL COMMENT '券名称',
    type            TINYINT DEFAULT 1 COMMENT '1满减 2折扣 3免上门费',
    min_amount      DECIMAL(8,2) DEFAULT 0.00 COMMENT '最低使用金额',
    discount_amount DECIMAL(8,2) DEFAULT 0.00 COMMENT '优惠金额',
    discount_rate   DECIMAL(3,2) DEFAULT 1.00 COMMENT '折扣率',
    total_count     INT UNSIGNED DEFAULT 0 COMMENT '总数量',
    used_count      INT UNSIGNED DEFAULT 0 COMMENT '已使用数',
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    is_active       TINYINT DEFAULT 1,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='优惠券表';

-- --------------------------------------------
-- 12. 用户优惠券关联表
-- --------------------------------------------
CREATE TABLE user_coupons (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED NOT NULL,
    coupon_id   INT UNSIGNED NOT NULL,
    order_id    BIGINT UNSIGNED DEFAULT NULL COMMENT '使用订单',
    status      TINYINT DEFAULT 0 COMMENT '0未使用 1已使用 2已过期',
    used_at     TIMESTAMP NULL,
    expire_at   TIMESTAMP NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_coupon (user_id, coupon_id, created_at)
) ENGINE=InnoDB COMMENT='用户优惠券';

-- --------------------------------------------
-- 13. 地址簿表
-- --------------------------------------------
CREATE TABLE addresses (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED NOT NULL,
    contact_name    VARCHAR(50) NOT NULL,
    contact_phone   VARCHAR(20) NOT NULL,
    address         VARCHAR(255) NOT NULL,
    lat             DECIMAL(10,8) DEFAULT NULL,
    lng             DECIMAL(11,8) DEFAULT NULL,
    is_default      TINYINT DEFAULT 0 COMMENT '0否 1是',
    tag             VARCHAR(20) DEFAULT '' COMMENT '家/公司/父母',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_user_addr (user_id)
) ENGINE=InnoDB COMMENT='地址簿';

-- --------------------------------------------
-- 14. 保修记录表
-- --------------------------------------------
CREATE TABLE warranties (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id        BIGINT UNSIGNED NOT NULL,
    warranty_no     VARCHAR(30) NOT NULL COMMENT '保修编号',
    master_id       BIGINT UNSIGNED NOT NULL,
    user_id         BIGINT UNSIGNED NOT NULL,
    service_parts   VARCHAR(255) DEFAULT '' COMMENT '保修部件',
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL COMMENT '90天保修期',
    status          TINYINT DEFAULT 1 COMMENT '1保修中 2保修过期 3已返修',
    repair_count    INT UNSIGNED DEFAULT 0 COMMENT '返修次数',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_warranty_no (warranty_no),
    KEY idx_order_warranty (order_id)
) ENGINE=InnoDB COMMENT='保修记录';

-- --------------------------------------------
-- 15. 投诉表
-- --------------------------------------------
CREATE TABLE complaints (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(20) NOT NULL COMMENT '投诉编号',
    order_id        BIGINT UNSIGNED NOT NULL,
    user_id         BIGINT UNSIGNED NOT NULL,
    master_id       BIGINT UNSIGNED NOT NULL,
    type            VARCHAR(50) NOT NULL COMMENT '投诉类型',
    content         TEXT NOT NULL,
    images          JSON,
    status          TINYINT DEFAULT 0 COMMENT '0待处理 1处理中 2已完结',
    handler_id      BIGINT UNSIGNED DEFAULT NULL COMMENT '处理人',
    handle_result   TEXT COMMENT '处理结果',
    handle_at       TIMESTAMP NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_complaint_code (code)
) ENGINE=InnoDB COMMENT='投诉表';

-- --------------------------------------------
-- 16. 师傅申诉表
-- --------------------------------------------
CREATE TABLE appeals (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id        BIGINT UNSIGNED NOT NULL,
    master_id       BIGINT UNSIGNED NOT NULL,
    type            VARCHAR(50) NOT NULL COMMENT '申诉类型',
    claim           VARCHAR(255) DEFAULT '' COMMENT '申诉主张',
    description     TEXT,
    status          TINYINT DEFAULT 0 COMMENT '0审核中 1已通过 2已驳回',
    handler_id      BIGINT UNSIGNED DEFAULT NULL,
    handle_result   TEXT,
    handle_at       TIMESTAMP NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT='师傅申诉';

-- --------------------------------------------
-- 17. 财务流水表
-- --------------------------------------------
CREATE TABLE transactions (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id        BIGINT UNSIGNED NOT NULL,
    type            TINYINT NOT NULL COMMENT '1服务收入 2师傅结算 3退款 4提现 5充值',
    amount          DECIMAL(10,2) NOT NULL,
    platform_income DECIMAL(10,2) DEFAULT 0.00,
    master_income   DECIMAL(10,2) DEFAULT 0.00,
    user_id         BIGINT UNSIGNED DEFAULT NULL,
    master_id       BIGINT UNSIGNED DEFAULT NULL,
    status          TINYINT DEFAULT 1 COMMENT '0待处理 1已完成 2失败',
    remark          VARCHAR(255) DEFAULT '',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_order_txn (order_id),
    KEY idx_type (type, created_at)
) ENGINE=InnoDB COMMENT='财务流水';

-- --------------------------------------------
-- 18. 消息通知表
-- --------------------------------------------
CREATE TABLE messages (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED DEFAULT NULL COMMENT '用户ID',
    master_id       BIGINT UNSIGNED DEFAULT NULL COMMENT '师傅ID',
    type            TINYINT DEFAULT 1 COMMENT '1系统 2订单 3财务 4营销',
    title           VARCHAR(100) NOT NULL,
    content         TEXT,
    is_read         TINYINT DEFAULT 0 COMMENT '0未读 1已读',
    extra           JSON COMMENT '扩展数据',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_user_msg (user_id, is_read, created_at),
    KEY idx_master_msg (master_id, is_read, created_at)
) ENGINE=InnoDB COMMENT='消息通知';

-- --------------------------------------------
-- 19. 管理员表
-- --------------------------------------------
CREATE TABLE admins (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(50) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    real_name       VARCHAR(50) DEFAULT '',
    role            VARCHAR(50) DEFAULT 'operator' COMMENT '超级管理员/运营/财务/客服/技术',
    status          TINYINT DEFAULT 1 COMMENT '0禁用 1正常',
    last_login_at   TIMESTAMP NULL,
    last_login_ip   VARCHAR(50) DEFAULT '',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_admin_username (username)
) ENGINE=InnoDB COMMENT='管理员表';

-- --------------------------------------------
-- 20. 操作日志表
-- --------------------------------------------
CREATE TABLE admin_logs (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    admin_id    BIGINT UNSIGNED NOT NULL,
    action      VARCHAR(50) NOT NULL,
    object_type VARCHAR(50) DEFAULT '' COMMENT '操作对象类型',
    object_id   VARCHAR(50) DEFAULT '' COMMENT '操作对象ID',
    content     TEXT COMMENT '操作内容',
    ip          VARCHAR(50) DEFAULT '',
    result      TINYINT DEFAULT 1 COMMENT '0失败 1成功',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_admin_logs (admin_id, created_at),
    KEY idx_action (action)
) ENGINE=InnoDB COMMENT='操作日志';

-- --------------------------------------------
-- 21. 平台配置表
-- --------------------------------------------
CREATE TABLE settings (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    key         VARCHAR(50) NOT NULL,
    value       TEXT,
    description VARCHAR(255) DEFAULT '',
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_setting_key (key)
) ENGINE=InnoDB COMMENT='平台配置';

INSERT INTO settings (key, value, description) VALUES
('site_name', '王师傅维修', '站点名称'),
('service_phone', '029-8888-XXXX', '客服电话'),
('work_hours', '08:00-22:00', '服务时间'),
('deposit_amount', '30.00', '上门费定金'),
('commission_rate', '0.10', '平台抽佣比例'),
('warranty_days', '90', '保修天数'),
('geo_city', '西安', '服务城市'),
('geo_address', '陕西省西安市雁塔区科技路38号', '公司地址');

-- --------------------------------------------
-- 22. 师傅排班表
-- --------------------------------------------
CREATE TABLE schedules (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    master_id   BIGINT UNSIGNED NOT NULL,
    day_of_week TINYINT NOT NULL COMMENT '1-7 周一到周日',
    is_working  TINYINT DEFAULT 1 COMMENT '0休息 1工作',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_master_schedule (master_id, day_of_week)
) ENGINE=InnoDB COMMENT='排班表';

-- --------------------------------------------
-- 23. 师傅请假记录表
-- --------------------------------------------
CREATE TABLE leaves (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    master_id   BIGINT UNSIGNED NOT NULL,
    leave_date  DATE NOT NULL,
    reason      VARCHAR(255) DEFAULT '',
    status      TINYINT DEFAULT 1 COMMENT '0取消 1有效',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_master_leave (master_id, leave_date)
) ENGINE=InnoDB COMMENT='请假记录';

-- ============================================
-- 初始化默认数据
-- ============================================

-- 默认管理员
INSERT INTO admins (username, password_hash, real_name, role) VALUES
('admin', '$2y$10$hashedpasswordplaceholder', '张总', 'super_admin'),
('finance', '$2y$10$hashedpasswordplaceholder', '赵财务', 'finance'),
('operator', '$2y$10$hashedpasswordplaceholder', '李运营', 'operator'),
('service', '$2y$10$hashedpasswordplaceholder', '王客服', 'customer_service');

-- ============================================
-- 索引优化汇总
-- ============================================

-- 订单表复合索引（高频查询）
-- ALTER TABLE orders ADD INDEX idx_user_status (user_id, status, created_at);
-- ALTER TABLE orders ADD INDEX idx_master_status (master_id, status, created_at);
-- ALTER TABLE orders ADD INDEX idx_geo_search (lat, lng, status);

-- 师傅表地理位置索引（附近师傅搜索）
-- ALTER TABLE masters ADD INDEX idx_geo (today_lat, today_lng, is_working, status);
