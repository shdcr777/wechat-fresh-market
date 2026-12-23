# 生鲜超市 · 微信小程序

使用微信原生小程序和云开发实现的生鲜购物课程项目。支持分类选购、搜索、收藏、购物车、地址管理、模拟下单、历史订单和复购。

![使用演示商品的界面预览](docs/preview.png)

## 运行

1. 将 `project.config.example.json` 复制为 `project.config.json`，填写自己的小程序 AppID。
2. 将 `miniprogram/env.example.js` 复制为 `miniprogram/env.local.js`，填写云开发环境 ID。
3. 使用微信开发者工具导入项目根目录，部署 `cloudfunctions/login` 并在云端安装依赖。
4. 创建 `users`、`categories`、`products`、`favorites`、`addresses` 和 `orders` 集合。商品与分类需允许客户端读取，个人数据按用户隔离。
5. 添加分类和商品后编译运行。分类包含 `name` 和 `sort`，商品使用 `name`、`categoryId`、`price`、`unit`、`stock`、`imgFileId` 和 `isOnSale`。请将上架状态设置为布尔值 true，并使用自己上传的图片文件 ID。

本仓库包含 12 个正式页面、登录云函数和本地模拟测试。完成配置后可使用 Node.js 运行 `node tools/test.js`。商品、用户及订单数据需要自行准备。下单仅用于演示，无真实支付或配送。

图标采用 Lucide，许可见 [LICENSE](miniprogram/images/ui/LICENSE.txt)。
