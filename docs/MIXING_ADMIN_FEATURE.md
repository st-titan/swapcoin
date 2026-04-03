# 混币功能管理后台

## 概述

管理后台提供了对混币功能的开关控制，管理员可以随时启用或禁用混币服务。

---

## 功能说明

### 混币开关

在管理后台的 **System Settings** 页面，有一个混币功能开关：

```
┌──────────────────────────────────────────────────────┐
│ Privacy Mixing                                       │
│ Allow users to use coin mixing for privacy protection│
│                                                      │
│  [Toggle Switch]  Enabled/Disabled                   │
└──────────────────────────────────────────────────────┘
```

### 状态指示

- **Enabled (绿色)**: 混币功能已启用，用户可以创建隐私交换
- **Disabled (红色)**: 混币功能已禁用，用户只能创建标准交换

---

## API 端点

### 1. 获取混币状态 (Public)

```http
GET /api/v1/config/mixing
```

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true,
    "min_anonymity_set": 5,
    "max_anonymity_set": 100
  }
}
```

### 2. 切换混币开关 (Admin Only)

```http
POST /api/v1/admin/config/mixing/toggle
Authorization: Bearer {admin_token}

{
  "enabled": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": false,
    "min_anonymity_set": 5,
    "max_anonymity_set": 100
  }
}
```

### 3. 获取所有配置 (Admin Only)

```http
GET /api/v1/admin/config
Authorization: Bearer {admin_token}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "key": "mixing",
      "value": {"enabled": true, "min_anonymity_set": 5, "max_anonymity_set": 100},
      "description": "Mixing service configuration",
      "updated_at": "2024-01-15T10:30:00Z"
    },
    {
      "key": "fees",
      "value": {"standard_rate": 0.005, "enhanced_rate": 0.006, "maximum_rate": 0.015},
      "description": "Fee rates configuration",
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### 4. 更新配置 (Admin Only)

```http
POST /api/v1/admin/config/mixing
Authorization: Bearer {admin_token}

{
  "value": {
    "enabled": true,
    "min_anonymity_set": 10,
    "max_anonymity_set": 200
  }
}
```

---

## 前端行为

### 当混币被禁用时

1. **Web 前端:**
   - 隐私交换选项卡被隐藏或禁用
   - 显示提示信息："Privacy mixing is currently unavailable"

2. **移动端 App:**
   - 隐私交换选项显示为灰色/禁用状态
   - 提示用户混币功能暂时不可用

3. **API 响应:**
   ```json
   {
     "success": false,
     "error": "Privacy mixing is currently disabled"
   }
   ```

---

## 数据库配置

混币配置存储在 `system_config` 表中：

```sql
SELECT * FROM system_config WHERE key = 'mixing';

-- 结果:
-- key    | value                                                    | description
-- mixing | {"enabled": true, "min_anonymity_set": 5, "max_anonymity_set": 100} | Mixing service configuration
```

---

## 使用示例

### 1. 在管理后台关闭混币

```bash
# 1. 登录管理后台
# 访问 http://localhost:3002/settings

# 2. 找到 "Privacy Mixing" 部分

# 3. 点击 Toggle Switch 关闭混币

# 4. 系统会显示确认消息：
# "Privacy mixing has been disabled"
```

### 2. 通过 API 关闭混币

```bash
curl -X POST "http://localhost:3000/api/v1/admin/config/mixing/toggle" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "enabled": false
  }'
```

### 3. 检查当前混币状态

```bash
curl "http://localhost:3000/api/v1/config/mixing"
```

---

## 安全说明

1. **权限控制**: 只有管理员可以修改混币开关
2. **审计日志**: 所有配置变更都会记录 `updated_by` 和 `updated_at`
3. **实时生效**: 更改后立即生效，无需重启服务

---

## 相关文件

| 文件 | 说明 |
|------|------|
| `backend/migrations/002_system_config.sql` | 数据库表结构 |
| `backend/crates/swapcoin-core/src/config.rs` | 配置模型 |
| `backend/crates/swapcoin-api/src/config_handlers.rs` | API 处理器 |
| `admin/src/app/settings/page.tsx` | 管理后台设置页面 |

---

## 故障排查

### 混币开关不生效

1. 检查数据库配置是否正确加载
2. 确认 API 响应中 `enabled` 字段值
3. 检查前端是否正确读取配置

### 无法访问管理后台

1. 确认用户有 `is_admin = true` 权限
2. 检查 Authorization header 是否正确设置
3. 验证 token 格式："Bearer {user_uuid}"

---

**版本**: 1.0.0  
**更新日期**: 2026-03-04
