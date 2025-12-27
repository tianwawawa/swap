# MetaNodeSwap DEX 前端业务教学文档


## 项目概述

MetaNodeSwap 是一个基于 Uniswap V3 设计的去中心化交易所（DEX）前端应用，运行在 Sepolia 测试网络上。该平台提供了完整的代币交换、流动性管理和头寸管理功能。


### 主要特性

- 🔄 **代币交换**: 支持任意 ERC20 代币之间的交换
- 💧 **流动性池管理**: 创建池子、添加/移除流动性
- 📊 **头寸管理**: 查看和管理用户的流动性头寸
- 🎨 **现代化 UI**: 基于 Tailwind CSS 的响应式设计
- 🔗 **Web3 集成**: 支持 MetaMask 等钱包连接
- 📈 **数据可视化**: 实时显示池子统计和交易记录

### 技术栈

- **框架**: Next.js 16 (App Router)
- **样式**: Tailwind CSS 4
- **Web3**: Wagmi + Viem + RainbowKit
- **状态管理**: React Query (TanStack Query)
- **语言**: TypeScript
- **包管理器**: Bun

---


### 1. 代币铸造 (Release)

**路径**: `/release`

**功能描述**:
- 部署 ERC20 代币合约
- 自动铸造初始代币
- 快速添加到钱包
- 跳转到添加流动性

**核心组件**: `ReleasePage`

**业务流程**:

1. **部署合约**
   - 输入代币名称 (Name)
   - 输入代币符号 (Symbol)
   - 点击部署按钮
   - 等待交易确认

2. **完成部署**
   - 显示合约地址
   - 提示已自动铸造 100,000 代币
   - 提供"添加到钱包"按钮
   - 提供"去添加流动性"按钮

**关键功能**:
- 使用 `walletClient.deployContract` 部署合约
- 合约部署后自动铸造初始代币
- 支持添加到 MetaMask 等钱包

**关键代码位置**:
- 页面: `src/app/release/page.tsx`
- 合约配置: `src/lib/release-contract.ts`




### 2. 流动性池 (Pools)

**路径**: `/pools`

**功能描述**:
- 查看所有可用的流动性池
- 显示池子的关键指标（TVL、24h 交易量、费率等）
- 点击池子查看详细信息

**核心组件**: `PoolsPage`

**显示信息**:

1. **池子基本信息**
   - 交易对（Token0/Token1）
   - 费率等级（0.05%, 0.3%, 1%）
   - 池子地址

2. **池子统计数据**
   - TVL (总锁定价值)
   - 24h 交易量
   - APR (年化收益率)
   - 流动性数量

3. **操作按钮**
   - "Add Pool" - 跳转到添加流动性页面

**数据来源**:
- 后端 API: `/api/pools`
- 从数据库获取池子列表和统计数据

**关键代码位置**:
- 页面: `src/app/pools/page.tsx`
- API: `src/app/api/pools/route.ts`

---

### 3. 流动性管理 (Liquidity)

**路径**: `/liquidity`

**功能描述**:
- 创建新的流动性池
- 向现有池子添加流动性
- 管理流动性头寸

**核心组件**: `LiquidityManager`

**业务流程**:

#### 步骤 1: 选择池子参数

用户需要选择:
- Token0 地址
- Token1 地址
- 费率等级 (500, 3000, 10000)
- 链 ID (当前为 Sepolia: 11155111)

#### 步骤 2: 搜索池子

系统会调用 `/api/pools/check` 检查池子是否存在:

- **如果池子存在**:
  - 显示池子地址和索引
  - 提供两个选项:
    1. 使用现有池子
    2. 创建新池子

- **如果池子不存在**:
  - 提示将创建新池子
  - 进入添加流动性界面

#### 步骤 3: 添加流动性

**对于新池子**:
1. 设置初始价格比率 (Token0:Token1)
2. 输入两个代币的数量
3. 系统根据价格比率自动计算对应数量
4. 检查代币授权
5. 执行创建池子并添加流动性的交易

**对于已存在池子**:
1. 输入代币数量
2. 系统根据池子当前价格计算对应数量
3. 检查代币授权
4. 执行添加流动性交易

**关键功能**:

1. **价格计算**
   - 新池子: 使用用户设置的初始价格比率
   - 已存在池子: 调用 `/api/pools/price` 获取当前价格

2. **代币授权**
   - 自动检查两个代币的授权状态
   - 分别授权（如果需要）

3. **交易执行**
   - 新池子: 调用 `PoolManager.createAndInitializePoolIfNecessary`
   - 已存在池子: 调用 `PositionManager.mint`

**关键代码位置**:
- 组件: `src/components/pools/LiquidityManager.tsx`
- Hook: `src/hooks/useCreatePool.ts`
- API: 
  - `src/app/api/pools/check/route.ts`
  - `src/app/api/pools/price/route.ts`

---


### 4. 代币交换 (Swap)

**路径**: `/` (主页)

**功能描述**:
- 用户可以在两个代币之间进行交换
- 实时获取价格报价
- 支持滑点设置
- 自动检查代币授权状态

**核心组件**: `SwapInterface`

**主要功能点**:

1. **代币选择**
   - 从预定义代币列表中选择
   - 支持快速切换输入/输出代币

2. **价格报价**
   - 实时调用后端 API 获取最优价格
   - 显示价格影响和预估输出数量
   - 支持模拟报价（当池子不存在时）

3. **代币授权**
   - 自动检测是否需要授权
   - 一键授权功能
   - 授权后自动刷新状态

4. **交易执行**
   - 调用 SwapRouter 合约执行交换
   - 实时显示交易状态（等待确认、确认中、成功）
   - 显示交易哈希

**业务流程**:

```
1. 用户选择输入代币和输出代币
2. 输入交换数量
3. 系统自动获取价格报价（防抖 500ms）
4. 检查代币授权状态
5. 如需授权，先执行授权交易
6. 用户确认交换
7. 执行交换交易
8. 等待交易确认
9. 显示交易结果
```

**关键代码位置**:
- 组件: `src/components/swap/SwapInterface.tsx`
- Hook: `src/hooks/useSwap.ts`
- API: `src/app/api/quote/route.ts`

---


### 5. 池子详情 (Pool Detail)

**路径**: `/pools/[address]`

**功能描述**:
- 查看特定池子的详细信息
- 显示池子的历史交易记录
- 显示价格图表和流动性分布

**核心组件**: `PoolDetailClient`

**显示内容**:

1. **池子概览**
   - 交易对信息
   - 当前价格
   - TVL 和交易量
   - 费率信息

2. **交易历史**
   - 最近的交换记录
   - 交易哈希、时间、数量等

3. **操作选项**
   - 添加流动性
   - 移除流动性
   - 查看头寸

**关键代码位置**:
- 页面: `src/app/pools/[address]/page.tsx`
- 客户端组件: `src/app/pools/[address]/PoolDetailClient.tsx`
- API: `src/app/api/pools/[address]/route.ts`

---

