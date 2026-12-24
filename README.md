<div align="center">
  <img src="miniprogram/images/ui/Sprout.png" width="52" alt="">
  <h1>生鲜超市</h1>
  <p>用微信原生小程序和云开发，完成从挑选食材到再次购买的购物流程。</p>
  <p><strong>12 个页面</strong>　·　JavaScript　·　WXML / WXSS　·　微信云开发</p>
  <p><a href="#购物体验">购物体验</a>　/　<a href="#实现细节">实现细节</a>　/　<a href="#快速开始">快速开始</a>　/　<a href="#本地测试">本地测试</a></p>
</div>

![首页双列商品、分类选购与购物车勾选结算](docs/preview.png)

<p align="center"><sub>首页 · 分类 · 购物车　｜　使用演示商品生成的本地界面预览</sub></p>

> [!NOTE]
> 这是一个课程项目。提交模拟订单会保存商品和收货信息，不涉及真实支付、扣减库存或配送。体验时请使用虚构的收货信息。

## 购物体验

可以先把草莓、青提和蜜橘加入购物车，只勾选草莓和蜜橘结算。提交成功后，青提仍留在购物车。下次打开订单点「再买一次」，小程序会按最新价格和可用库存重新加购。

| 商品详情 | 确认订单 | 订单详情 |
| :---: | :---: | :---: |
| [![商品大图、规格和库存](docs/product.png)](docs/product.png) | [![核对地址、清单与金额](docs/checkout.png)](docs/checkout.png) | [![查看模拟订单并再次购买](docs/order.png)](docs/order.png) |
| 收藏、加购或立即购买 | 选择地址，核对数量和总价 | 查看下单记录，按需复购 |

- **找食材**　首页展示分类和双列商品，分类页保留侧栏。支持关键词搜索、价格排序、分页加载和最近搜索。
- **挑商品**　未登录也能加购。首页、分类页和收藏页共用数量控件，购物车支持全选、单选和批量移除。
- **管理常用信息**　登录后可以管理收藏、收货地址和历史订单。浏览记录保存在本机，可随时清空。

## 实现细节

| 场景 | 处理方式 | 对应源码 |
| --- | --- | --- |
| 快速切换分类或排序 | 为请求编号，只用最新一次响应更新列表，避免旧结果覆盖当前筛选 | [商品查询](miniprogram/lib/catalog.js) |
| 多个页面调整数量 | 复用购物车读写、库存判断与角标更新逻辑。单价转为分后再累计，展示时保留两位小数 | [购物车工具](miniprogram/lib/shop.js) |
| 确认页停留期间商品变价 | 提交前重新读取商品与地址。价格、规格或地址变化时提示重新确认，库存不足时暂停提交 | [订单确认](miniprogram/pages/checkout/checkout.js) |
| 连续点击提交 | 用页面状态阻止进行中的重复提交。成功后只移除已结算商品，立即购买不清空购物车 | [提交逻辑](miniprogram/pages/checkout/checkout.js) |
| 历史订单中有商品下架 | 复购时跳过下架商品，扣除购物车已有数量后，按剩余库存加购 | [复购逻辑](miniprogram/lib/orders.js) |

**数据如何保存**

- **本地缓存**保存购物车、搜索历史和浏览记录。退出登录时清空这些记录。
- **登录云函数**从微信上下文获取用户标识，首次登录时建立用户记录。见 [login](cloudfunctions/login/index.js)。
- **云数据库**存储商品、分类和用户数据。下单时保存当时的商品信息及地址快照，便于回看历史订单。
- **云存储**提供商品图片。页面布局和通用控件分别见 [页面目录](miniprogram/pages) 和 [共享模板](miniprogram/lib/ui.wxml)。

## 快速开始

准备微信开发者工具、自己的小程序 AppID 和云开发环境。若只想验证购物逻辑，可以直接跳到[本地测试](#本地测试)。

### 1. 准备本地配置

在项目根目录打开 PowerShell，首次运行时复制两份配置模板。

```powershell
Copy-Item project.config.example.json project.config.json
Copy-Item miniprogram/env.example.js miniprogram/env.local.js
```

| 文件 | 需要填写的值 |
| --- | --- |
| `project.config.json` | 将 `appid` 改为自己的微信小程序 AppID |
| `miniprogram/env.local.js` | 将 `env` 改为自己的云开发环境 ID |

两份本地配置已列入 [.gitignore](.gitignore)。在微信开发者工具中导入项目根目录，选择对应的云环境，右键 `cloudfunctions/login`，选择「上传并部署：云端安装依赖」。

### 2. 创建云数据库集合

| 集合 | 用途 |
| --- | --- |
| `categories`、`products` | 分类、商品价格、库存与图片文件 ID |
| `users` | 登录云函数创建的用户记录 |
| `favorites`、`addresses`、`orders` | 用户收藏、收货地址和模拟订单 |

商品和分类需要允许客户端读取。个人数据应按用户隔离，登录用户只能访问自己的记录。仓库不包含线上数据库和用户数据。

### 3. 添加第一件商品

先在 `categories` 中添加一条分类记录，记下系统生成的 `_id`。

```json
{ "name": "新鲜水果", "sort": 1 }
```

将一张商品图上传到云存储，再将下面的示例添加到 `products`。把两个占位值换成刚才的分类 ID 和云存储文件 ID。

```json
{
  "name": "红颜草莓",
  "categoryId": "替换为分类的 _id",
  "price": 19.9,
  "unit": "250g / 盒",
  "stock": 12,
  "imgFileId": "替换为云存储文件 ID",
  "tags": ["香甜多汁"],
  "isOnSale": true
}
```

编译后在首页搜索「草莓」，加购一盒并打开购物车，合计应为 **¥19.90**。如果列表为空，先确认 `isOnSale` 是布尔值 `true`，再检查云环境和集合读取权限。

## 本地测试

使用 Node.js 18 或更高版本。在项目根目录执行以下 PowerShell 命令即可运行模拟测试，无需真实云环境。

```powershell
if (-not (Test-Path miniprogram/env.local.js)) {
  Copy-Item miniprogram/env.example.js miniprogram/env.local.js
}
node tools/test.js
```

[测试脚本](tools/test.js)在内存中模拟微信 API 和云数据库，覆盖搜索分页、库存限制、部分结算、变价确认、重复提交、复购和登录恢复。云端权限和真机交互需要另行验证。

---

图标来自 [Lucide](https://lucide.dev/)，许可见 [LICENSE.txt](miniprogram/images/ui/LICENSE.txt)。
