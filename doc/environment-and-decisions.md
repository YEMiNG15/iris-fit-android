# 环境与技术选型

本文记录 Iris Fit Android 的技术选型、阶段 0 实测工具链和 Android 真机构建步骤。项目采用 React Native 界面与 Kotlin 原生模块，照片试戴将在阶段 1 接入。

## 技术决策

| 决策 | 理由与边界 |
| --- | --- |
| React Native + Expo + TypeScript | 面向 Android 的应用界面，不把网站套入 WebView。Expo 管理构建与原生模块对接；首版不把 iOS 纳入交付。 |
| Reacticx | 按需引入触控组件并保留上游许可与来源。阶段 0 已在 Android 真机验证分段控件的点按、双向拖动和选中状态，源码与许可见[分段控件来源](../src/components/segmented-control/SOURCE.md)。 |
| Expo 本地 Kotlin 模块 | 阶段 0 已验证 TypeScript 调用 `IrisFit.ping()`。模块源文件放在 `modules/`，由 Expo 自动链接，后续从这里接入 MediaPipe 和照片合成。 |
| MediaPipe Face Landmarker | 首版使用 `IMAGE` 模式定位双眼，模型随包离线运行；以关键点和纹理合成实现试戴，不用生成式模型。 |
| 本地商品和购物车 | 商品浏览和购物车可在本机运行，无需后端、在线支付或推荐模型。持久化实现随首个可运行版本确认。 |

## 开发环境

以下为阶段 0 在 macOS 上通过构建和真机验收的版本组合。JavaScript 依赖的解析版本记录在 [package-lock.json](../package-lock.json)。

| 项目 | 阶段 0 实测版本 |
| --- | --- |
| Node.js / npm | `24.19.0` / `11.17.0` |
| Expo / Expo Dev Client | SDK 58（`expo@58.1.0`）/ `58.0.22` |
| React Native / React / TypeScript | `0.88.1` / `19.3.0` / `6.0.3` |
| Android Studio / JDK | `2026.2` / Homebrew OpenJDK `17.0.21.0.3` |
| Gradle Wrapper / Kotlin Gradle 插件 | `9.4.1` / `2.2.10` |
| Android SDK | 编译 API 37（`android-37.0`），目标 API 36，最低 API 24 |
| Build Tools / Platform-Tools（ADB） | `37.0.0` / `36.0.0` |
| NDK / CMake | `27.1.12297006` / `3.22.1` |
| 真机 | `NE2210`，Android 16（API 36），`arm64-v8a` |

在 Android Studio 的 SDK Manager 中检查 SDK 平台、Build Tools、Platform-Tools、NDK 和 CMake。在构建终端导出 `ANDROID_HOME` 和 `JAVA_HOME`，分别指向本机 Android SDK 和 JDK 17。如果在 Android Studio 中运行 Gradle，也将项目的 Gradle JDK 选为 JDK 17。

安装新原生依赖时用 `npx expo install` 选择与当前 Expo SDK 匹配的版本。提交依赖清单、锁文件和第三方许可，本机 SDK 路径、密钥和测试样张留在本机。

## 真机构建和验证

1. 在仓库根目录执行以下命令。使用 nvm 时，可先执行 `nvm use` 加载 [.nvmrc](../.nvmrc) 中的 Node.js 版本。

   ```sh
   export PATH="$JAVA_HOME/bin:$PATH"
   java -version
   npm ci
   npx expo prebuild --clean --platform android
   ```

   Prebuild 会重新生成根目录的 `android/`。原生模块源码保存在 `modules/`。如需用 Android Studio 调试原生代码，可打开生成的 `android/` 工程。

2. 在真机打开 USB 调试，通过 USB 连接开发机并在手机上接受授权。将下面的序列号替换为自己的测试机序列号。`get-state` 返回 `device` 后，将真机的 8081 端口转发到本机 Metro。

   ```sh
   DEVICE_SERIAL='你的测试机序列号'
   "$ANDROID_HOME/platform-tools/adb" -s "$DEVICE_SERIAL" get-state
   "$ANDROID_HOME/platform-tools/adb" -s "$DEVICE_SERIAL" reverse tcp:8081 tcp:8081
   REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1 npx expo run:android --device "$DEVICE_SERIAL"
   ```

   命令会构建和安装应用，并启动 Metro。手机出现系统安装确认时，核对包名 `io.github.dowdah.irisfit` 后确认。自定义 Kotlin 模块通过项目的 Expo Dev Client 开发版加载，运行时保持 Metro 在线。修改 Kotlin 代码或原生依赖后，重新执行构建和安装。

3. 打开验证页，点击「调用 Kotlin」，页面应显示 `IrisFit Android OK`。分别点按 A、B，并向两个方向拖动，确认高亮与「已选 A／B」一致。退出后从桌面重开应用，确认能直接回到验证页。这些场景已于 2026-11-30 在 Android 16 真机上通过。 [阶段 0 验收记录](https://github.com/dowdah/iris-fit-android/pull/2)

调试 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`。阶段 0 还通过了 `npx tsc --noEmit`、`npx expo install --check` 与 Expo Doctor 的全部检查。

## 后续阶段验证

- 阶段 1 将 `face_landmarker.task` 随应用打包，验证模型可离线读取，并用可公开样张验证正常图、无人脸输入和结果耗时。已在桌面样例验证的模型文件 SHA-256 为 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`。 [模型来源](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker/blob/main/face_landmarker.task)
- 阶段 3 使用内置 JavaScript bundle 的交付 APK 验证离线启动和首版流程。

参考：[Expo 本地 Android 构建](https://docs.expo.dev/guides/local-app-development/) · [自定义原生代码](https://docs.expo.dev/workflow/customizing/) · [MediaPipe Android 示例](https://github.com/google-ai-edge/mediapipe-samples/tree/main/examples/face_landmarker/android)
