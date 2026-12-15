# Hachile Graph 社群关系图谱

<div align="center">
  <img alt="Worker tests" src="https://img.shields.io/badge/worker_tests-3_cases-28a585">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Graph storage schema v1" src="https://img.shields.io/badge/schema-v1-8e72ef">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-Canvas-f0ce38">
</div>

[打开图谱](https://graph.hachile.org/) ｜ [自愿参与](https://graph.hachile.org/#join) ｜ [原始社群目录](https://groups.hachile.org/)

从一个熟悉的群出发，找出讨论相近话题的其他社群。图谱收录 111 个公开 QQ 群，分为校园生活、科技与 AI、竞赛与学习、小马同好、游戏与创作、兴趣与交流六类。

## 目录

[浏览图谱](#浏览图谱) ｜ [参与和撤回](#参与和撤回) ｜ [本地运行](#本地运行) ｜ [接口](#接口) ｜ [部署](#部署) ｜ [贡献](#贡献) ｜ [许可](#许可)

## 浏览图谱

「小马同好」的 30 个社群默认折叠。点击图中的分类圆点、分类旁的加减号或列表上方的展开按钮，可在 81 个与 111 个社群之间切换。折叠时，搜索只显示该分类的匹配数量，展开后可查看具体社群。加入图谱时也可单独展开此分类，收起不会取消已选的群。

搜索群名、话题或公开群号，也可以点击分类缩小范围。拖动平移图谱，使用滚轮或双指缩放。点击社群可以复制群号、查看话题和关联社群。切换到「社群列表」即可按名称逐项浏览。

| 连线 | 含义 |
| --- | --- |
| 彩色实线 | 根据公开目录整理的分类归属 |
| 细虚线 | 两个社群至少有一个相同的话题标签 |
| 亮色粗线 | 至少 3 份不同凭据的记录同时选中了这两个群 |

分类和话题无需参与数据即可显示。共同参与只统计自愿提交的记录，不能用来推算真实人数或确认某个人的群成员身份。

## 参与和撤回

1. 点击「加入图谱」，选择自己已加入的 2 至 10 个群。
2. 阅读并勾选同意项，提交选择。无需填写个人 QQ 号、昵称或联系方式。
3. 在原浏览器打开「我的参与」，可修改选择或撤回整份记录。修改会替换原记录，撤回会删除它。共同提交数低于 3 时，对应连线不再公开。

> [!IMPORTANT]
> 浏览器将随机凭据及所选群 ID 保存在本地存储 `hachile-graph-v1` 中。清除站点数据、退出无痕会话或换用其他设备都可能失去修改和撤回能力。清除浏览器数据不会自动删除服务器记录。

Worker 用请求 IP 做短时写入限流。SQLite 表只保存凭据的 SHA-256 哈希与所选群 ID。公开读取接口仅返回达到门槛的社群对和每对的提交数。凭据由浏览器生成，同一个人可以在不同浏览器提交。

## 本地运行

前端使用浏览器原生模块和 Canvas，无需打包。以下命令使用 Python 3、Node.js 24 和 npm。在仓库根目录启动静态服务器。

```sh
python -m http.server 8031 --bind 127.0.0.1 --directory docs
```

另开终端，从仓库根目录启动本地 Worker。

```sh
cd worker
npm ci
npm test
npm run dev
```

访问 [本地页面](http://127.0.0.1:8031/)。开发配置接受该来源的请求，前端连接 `http://127.0.0.1:8791`。只启动前端也可以浏览、搜索和筛选公开目录。

## 接口

生产接口位于 `https://graph-api.hachile.org`。写入请求使用 JSON，必须带有配置允许的站点来源。每个 IP 的写入限制配置为每分钟 8 次。

| 方法 | 路径 | 请求与响应 |
| --- | --- | --- |
| GET | `/api/graph` | 返回 `threshold` 和 `edges`，每条边含 `a`、`b`、`count` |
| PUT | `/api/participation` | 传入 `token`、互不重复的 `groups` 数组和 `consent: true`，新增或替换记录 |
| DELETE | `/api/participation` | 传入原 `token` 删除记录 |

凭据格式为 64 位小写十六进制字符串。请勿在日志、问题报告或截图中分享凭据。

## 部署

- GitHub Pages 从 `main` 分支的 `/docs` 目录发布，域名写在 [docs/CNAME](docs/CNAME)。
- [worker/wrangler.jsonc](worker/wrangler.jsonc) 指定 API 域名、允许的来源、限流和 SQLite Durable Object 迁移。使用有权限的 Cloudflare 账号在 `worker` 目录运行 `npm run deploy`。
- 自行托管时请同时调整 CNAME、[前端接口地址](docs/app.js) 和 Worker 配置。图谱统计以 `GraphStore` 保存，前端与 Worker 共用 [社群目录](docs/groups.json)，修改目录后需部署两端。

## 贡献

只提交可以公开的社群资料。更新群名时请保留原有 ID，以便已有记录继续匹配。提交前运行 `npm test`（在 `worker` 目录内），并检查桌面和手机上的图谱、列表与参与对话框。测试提交请使用本地 Worker。

## 许可

项目代码采用 [MIT 许可证](LICENSE)。请尊重各社群的加入条件及成员隐私。
