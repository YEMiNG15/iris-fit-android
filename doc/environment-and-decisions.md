# 环境与技术选型

本文记录 Iris Fit Android 的技术选型和 Android 构建准备。项目使用 React Native 界面与 Kotlin 原生模块实现本地照片试戴。

## 技术决策

| 决策 | 理由与边界 |
| --- | --- |
| React Native + Expo + TypeScript | 面向 Android 的应用界面，不把网站套入 WebView。Expo 管理构建与原生模块对接；首版不把 iOS 纳入交付。 |
| Reacticx | 复用面向触屏的手势和动效组件。源码按需引入，保留上游许可与来源。先验证 Android 上的选中、拖拽和返回行为，再扩到更多页面。 |
| Expo 本地 Kotlin 模块 | 接 Android 端 MediaPipe 与照片合成，对外只暴露必要的接口。模块源文件放在 `modules/`，不把业务代码写进可能被 Expo Prebuild 重建的目录。 |
| MediaPipe Face Landmarker | 首版使用 `IMAGE` 模式定位双眼，模型随包离线运行；以关键点和纹理合成实现试戴，不用生成式模型。 |
| 本地商品和购物车 | 商品浏览和购物车可在本机运行，无需后端、在线支付或推荐模型。持久化实现随首个可运行版本确认。 |

## 开发环境

- Node.js 与包管理器版本要匹配选定的 Expo SDK；Android Studio、JDK、Android SDK、Platform Tools/ADB 要匹配该 SDK 的 Android 工程。团队先在一台机器完成可重复构建，再记录版本与锁文件，不把其他示例的版本直接当作本项目基线。
- 准备打开 USB 调试的 Android 真机，用 `adb devices` 确认设备已授权。选定实际测试设备后，记录机型和 Android 版本；最低系统版本以构建配置和实测为准。
- 依赖按 [Reacticx 安装文档](https://www.reacticx.com/docs/installation)逐个引入，使用 `npx expo install` 选择与项目 SDK 兼容的原生依赖。导入的源码、锁文件和第三方许可证随仓库维护；本机 SDK 路径、密钥和测试样张不提交。

## 初始化和真机验证

以下是脚手架建立后的操作路径，不表示当前仓库已经可以构建。

1. 用 [Expo 本地模块工具](https://docs.expo.dev/modules/get-started/)在项目中创建模块（`npx create-expo-module@latest --local`），选择 Android；先验证 TypeScript 能调用一个简单的 Kotlin 方法，再接图片渲染。
2. 从 [Hugging Face 模型页](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker/blob/main/face_landmarker.task)获取 `face_landmarker.task`。已在桌面样例验证的文件 SHA-256 为 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`。集成时校验文件并确认安装包能读取资源，而不是启动后再下载。
3. 执行 `npx expo run:android --device` 安装应用自己的 Android 开发构建，用 Android Studio 调试原生部分。Expo Go 不包含项目自定义 Kotlin 模块。变更原生依赖或 Kotlin 代码后重新构建。
4. 在真机用可公开的样张跑通试戴，记录正常图、无人脸输入、结果耗时和所用机型。另用内置 JavaScript bundle 的 APK 验证独立启动，确认其不依赖开发机上的 Metro。

参考：[Expo 本地 Android 构建](https://docs.expo.dev/guides/local-app-development/) · [自定义原生代码](https://docs.expo.dev/workflow/customizing/) · [MediaPipe Android 示例](https://github.com/google-ai-edge/mediapipe-samples/tree/main/examples/face_landmarker/android)
