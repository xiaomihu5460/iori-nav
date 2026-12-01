# MyNav 中文部署指南

本指南面向 Windows 用户。MyNav 保留原项目的 Cloudflare Pages + Pages Functions + D1 + KV 架构，不需要购买服务器。建议首次部署使用 GitHub 自动部署；之后推送代码即可触发更新。

## 一、推荐方式：GitHub 自动部署

### 1. 选择部署分支

打开你的仓库：

https://github.com/xiaomihu5460/iori-nav

当前 MyNav 开发版本位于 `mynav/development` 分支。首次部署时，在 Cloudflare Pages 创建项目并连接此仓库，生产分支选择：

`mynav/development`

构建设置：
- Framework preset：None
- Build command：`npm run build:css`
- Build output directory：`public`
- Root directory：留空（仓库根目录）

### 2. 创建 D1 数据库

在 Cloudflare 控制台进入 **存储和数据库 → D1 SQL 数据库**，创建数据库。名称可用 `book`。

### 3. 创建 KV 命名空间

进入 **存储和数据库 → Workers KV**，创建命名空间，例如 `NAV_AUTH`。

在该 KV 命名空间中创建两个键：
- `admin_username`：后台登录用户名
- `admin_password`：后台登录密码（请设置强密码）

请妥善保存密码，不要把真实密码提交到 GitHub。

### 4. 给 Pages 项目添加绑定

打开 Pages 项目 **设置 → 绑定**，添加：

| 变量名称 | 类型 | 绑定目标 |
| --- | --- | --- |
| `NAV_DB` | D1 数据库 | 刚创建的 D1 数据库 |
| `NAV_AUTH` | KV 命名空间 | 刚创建的 KV 命名空间 |

如果以后要使用 Cloudflare Workers AI 描述生成，再额外绑定 AI，变量名填写 `AI`。AI 不是网站基本运行的必需绑定。

### 5. 添加环境变量

在 Pages 项目 **设置 → 变量和机密** 中，至少建议设置：
- `SITE_NAME` = `MyNav`
- `SITE_DESCRIPTION` = `简洁、快速、可自定义的网址导航`
- `ENABLE_PUBLIC_SUBMISSION` = `false`

修改绑定或环境变量后，重新部署一次使配置生效。

### 6. 打开网站并登录后台

部署成功后，先打开 Cloudflare 分配的 `*.pages.dev` 地址。后台地址为：

`https://你的项目.pages.dev/admin`

使用 KV 中的 `admin_username` 和 `admin_password` 登录。首次打开时，应用会通过内置 schema 初始化逻辑准备数据库表；如果首页出现数据库错误，先检查 D1 绑定是否正确。

## 二、Windows 本地命令行部署（可选）

如果你不想使用 GitHub 自动部署，也可以在 Windows 上用 Wrangler 手动部署：

1. 安装 Node.js 22 或更新的 LTS 版本。
2. 在项目根目录复制 `wrangler.example.toml` 并改名为 `wrangler.toml`。
3. 在 Cloudflare 控制台创建 D1 和 KV，把各自的真实 ID 填入 `wrangler.toml`，不要保留 `PASTE_YOUR_..._HERE` 占位符。
4. 确保 `wrangler.toml` 中 D1 binding 是 `NAV_DB`、KV binding 是 `NAV_AUTH`。
5. 双击运行项目根目录的 `deploy.bat`，按提示登录并部署。

真实的 `wrangler.toml` 已加入 Git 忽略规则，不要上传到公开仓库。

## 三、常见问题

- **首页 500 / 数据库错误**：检查 Pages 项目的 D1 绑定名称是否准确为 `NAV_DB`。
- **后台无法登录**：检查 KV 绑定是否准确为 `NAV_AUTH`，并确认其中存在 `admin_username`、`admin_password` 两个键。
- **修改了 CSS 但页面没变化**：重新运行构建并部署；GitHub 自动部署会执行 `npm run build:css`。
- **AI 描述功能不可用**：检查后台 AI 提供商配置；若选择 Workers AI，还需绑定 `AI`。
- **收藏和置顶在哪里保存**：这两个个人快捷功能保存在当前浏览器的本地存储中，不会写入服务器数据库；换浏览器或清除站点数据后不会自动同步。

## 四、项目与分支

- 仓库：https://github.com/xiaomihu5460/iori-nav
- MyNav 开发分支：https://github.com/xiaomihu5460/iori-nav/tree/mynav/development
- 原始 `master` 分支未被此开发流程直接覆盖。
