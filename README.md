# D11 STOCK Native iOS / Android source

这是 React Native + Expo 原生应用源码，可提交到 GitHub，再用 EAS 云端 macOS 构建 iOS IPA。

## 当前包含
- 原生 iOS/Android 项目骨架
- SQLite 本地库存数据库（离线保存）
- 商品新增、编辑、删除、搜索
- 相机条码识别入口（EAN-13/EAN-8/Code128/Code39/QR）
- 商品拍照
- 电脑局域网同步接口客户端
- 中文 Light UI

## 重要：本仓库不是 IPA
IPA 必须在 Apple 构建环境中编译并签名。Windows 本机不能直接编译 iOS IPA。上传 GitHub 后，可用 Expo EAS Build 在云端 macOS 构建。

## GitHub 上传
1. 解压项目。
2. 新建 GitHub repository，例如 `d11-stock-native`。
3. 上传本目录全部文件（不要上传 node_modules、密钥或个人 Apple ID 密码）。
4. 在 Expo 创建账号并安装 EAS CLI：
   `npm install -g eas-cli`
5. 登录：
   `eas login`
6. 在项目目录初始化：
   `eas build:configure`
   将 app.json 的 `extra.eas.projectId` 替换为 EAS 给出的真实 projectId。
7. 安装依赖：
   `npm install`
8. 构建 iOS：
   `eas build --platform ios --profile preview`

## 免费个人签名的限制
- EAS iOS 构建/签名可能要求 Apple Developer 身份及相应凭据；免费 Apple ID 的侧载需要先获得可用的开发签名与 provisioning profile。
- 可在 Windows 使用 Sideloadly 对已构建的 IPA 进行个人 Apple ID 侧载签名（免费签名通常约 7 天有效，具体受 Apple 策略影响）。
- 不要把 Apple ID 密码、App-specific password、证书或 provisioning profile 提交到 GitHub。
- 第一次使用 EAS/Sideloadly 时请在官方客户端内完成授权，不要把密码发给任何人。

## 电脑同步
默认示例地址为 `http://192.168.1.100:8765`，在 APP「同步」页修改成你电脑实际局域网 IPv4 地址。
电脑端需要运行兼容接口：
- POST /api/sync/push
- GET /api/sync/pull

注意：当前同步是开发阶段的基础上传/拉取示例，不是完整冲突解决协议；商品图片文件尚未上传到电脑端，删除墓碑、账号鉴权、HTTPS 和自动后台同步需要后续实现。先用测试数据验证，不要作为唯一库存账本。

## 技术栈
- Expo SDK 52 / React Native 0.76
- expo-sqlite
- expo-camera
- expo-image-picker
- expo-router
