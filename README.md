<p align="center">
  <img src="./public/icons/icon-512.png" width="96" height="96" alt="Gym Sport 荧光绿哑铃图标">
</p>

<h1 align="center">Gym Sport</h1>

<p align="center">
  <strong>免部署、免注册，<a href="https://george-kfc.github.io/fitness/">打开链接</a>就能记录训练。</strong><br>
  随时查看每个动作上次练了几组、用了多重、每组做了几次。<br>
  逐组记录或粘贴 GPT 训练总结，自动统计组数和训练容量。
</p>

<p align="center">
  <a href="https://github.com/george-kfc/fitness/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/george-kfc/fitness?label=Release&amp;color=cbfa59&amp;v=1.0.2"></a>
  <img alt="PWA Installable" src="https://img.shields.io/badge/PWA-Installable-7355ba">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-8873ff">
  <a href="./LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/License-MIT-56bd77"></a>
</p>

<p align="center">
  <a href="https://george-kfc.github.io/fitness/"><strong>在线使用 Gym Sport</strong></a>
  · <a href="https://github.com/george-kfc/fitness/releases/latest">下载自部署包</a>
  · <a href="#从一次训练开始">快速上手</a>
  · <a href="#数据与隐私">数据与隐私</a>
</p>

<p align="center">
  <a href="https://george-kfc.github.io/fitness/"><img src="docs/gym-sport-qr.png" width="148" height="148" alt="扫码打开 Gym Sport 公开版"></a><br>
  手机扫码即可使用，无需注册。iPhone 可用 Safari 打开，点「分享」→「添加到主屏幕」。
</p>

**[v1.0.2 更新日志](./CHANGELOG.md)** · 支持逐位输入小数重量。现在可以新建「胸日」等独立模板，也能只给本次训练改名。

公开版默认把记录保存在当前设备的浏览器中。换手机或清除网站数据前，请先到「设置」导出备份。

Gym Sport 基于 [Mocas-12 的 GymGym](https://github.com/Mocas-12/gym-gym) 独立开发。感谢原作者开放源码，让训练记录、休息计时与历史分析有了扎实的基础。

<p align="center">
  <img src="docs/home.png" width="320" alt="Gym Sport 首页，显示本周训练和最近三个动作的末组重量">
  <img src="docs/reference.png" width="320" alt="按部位查看每个动作最后一次训练的逐组记录">
</p>

以上截图使用虚构数据。首次打开时，训练历史与体重记录为空。

## 从一次训练开始

1. **训练前**，点首页「上次重量与次数」，选部位或搜索动作。即使上次练胸没做卧推，也能找到最近一次卧推的记录。
2. **训练中**，用模板或自由训练记录每一组。上次的重量与次数显示在输入框附近。
3. **训练后**，如果已有文字总结，点「导入 GPT 训练记录」，粘贴、核对后保存。同一次训练选一种方式记录即可。

可以用下面的示例试试预览。

```text
杠铃卧推 40kg×12，45kg×10，45kg×8
上斜哑铃卧推 14kg×10×3
绳索夹胸 10kg×15×2
下次建议
卧推先保持重量，关注最后一组的动作质量。
```

上面的示例共有 8 个正式组。「下次建议」会单独显示，不计入本次训练。文字在设备上解析，无需 GPT API 密钥，应用也不会读取聊天记录。

## 与 GymGym 1.3.1 相比

沿用原版的动作库、训练计划、休息计时、个人纪录和肌肉图。这个版本主要改进了以下使用场景。

| 场景 | Gym Sport 的改动 |
| --- | --- |
| 想查上次练了多少 | 首页预览末组数据，按部位或动作搜索，支持切换「各动作最近一次」和「按训练场次」 |
| 训练后已有一份文字总结 | 支持逐行文字和逐组表格，预览时可修正数据，保存时补建新动作 |
| 分清训练量和建议 | 按部位汇总组数和容量，标记暂记、半程、辅助和缺失次数，单独保存下次建议 |
| 体重记录在其他应用里 | 本机识别带日期和单位的截图，也可批量粘贴文字，按日期去重 |
| 希望自己保管备份 | 增加自托管的单人 Cloudflare 版本，支持跨设备同步和最近 30 个写入版本的恢复 |
| 在手机上快速操作 | 重新设计深色首页，集中展示本周进度、今日计划、自由训练与导入入口 |

**容量怎么算？** 每组记录重量乘以完整次数后相加。磅会换算成公斤，单侧或单只重量按输入值计算。热身、辅助、暂记和数据不全的组不计容量。容量适合对比同一动作在相同记录方式下的变化。

## 如何运行

- **直接使用（免部署）**　打开 [Gym Sport 公开版](https://george-kfc.github.io/fitness/) 即可开始，无需下载代码、注册账号或配置服务器。
- **自行部署**可以下载 [最新版](https://github.com/george-kfc/fitness/releases/latest) 的网页包，解压后把包含 index.html 的全部文件部署到独立 HTTPS 站点。用 Safari 打开，选择「分享 → 添加到主屏幕」。静态版默认在本机保存，无需注册。
- **私人云备份**可按 [Mac 操作说明](deploy/mac/使用说明.txt) 部署到自己的 Cloudflare 账号。每个单人部署只供一个人使用。不要把同步密钥发给他人。
- **开发者**可以安装 Node.js 24 后在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

`npm run build` 生成静态站点 dist。运行 `node scripts/build-personal.mjs` 可以构建私人版。将 personal-dist 下的 worker.mjs、static 目录与 deploy/mac 下的文件放在同一文件夹，保留 static 的目录结构。

```sh
npm test
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

## 数据与隐私

- 源码和网页包不包含使用者的训练数据库、同步密钥或体重截图。截图识别首次使用需要联网加载同源识别文件。保存前请核对日期、单位和小数点。
- 连接云备份后，已保存的训练、体重等数据会同步到所配置的服务。仅连接自己信任的服务。安装在不同域名或不同设备上的应用不会自动共享本地数据。
- 更换设备、清除浏览器数据或更新部署前，请在「设置」导出 JSON 备份。导入备份会替换本机记录。请勿将备份、密钥或私人截图提交到公开仓库。

## 致谢与许可

特别感谢 [Mocas-12 / GymGym](https://github.com/Mocas-12/gym-gym/tree/e7122ee12f46280d82d2830b1cac5455a29ab07a) 的作者及贡献者。Gym Sport 是独立维护的衍生项目。保留上游版权声明 **Copyright (c) 2026 wangqixiu** 和 [MIT 许可证](LICENSE)。

感谢 MuscleMap 的人体图数据与 Tesseract.js 的文字识别支持。详见 [第三方声明](NOTICE.md)。
