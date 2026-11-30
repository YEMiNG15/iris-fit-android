# 项目协作约定

1. 开始工作前，阅读 [项目概览](README.md)、[系统架构](doc/architecture.md)和[环境与技术选型](doc/environment-and-decisions.md)（项目初始化阶段建立），并查阅 `doc/` 下与任务相关的正式文档。如果本机有 [阶段交接](doc/local/handoff.md)和[工作日志](doc/local/agent-worklog.md)，请先了解最近的进度。
2. 正式文档纳入 Git。`doc/local/` 用于脱敏的本机交接、工作记录、本地测试样张与临时调查，整个目录由 Git 忽略。阶段结束或完成重要变更后更新本机交接和工作日志。
3. 进行阶段修改时，除非用户另有要求，先创建新分支，在阶段内分批提交并推送。阶段验收通过后开启 PR。PR 须通过用户查验或独立 Agent 审查，并通过 GitHub Checks (如果有)，方可用 squash merge 合并到主分支。合并后删除该分支的本地和远程引用。
4. Agent 每完成一轮修改，应及时更新 [阶段交接](doc/local/handoff.md) 和 [工作日志](doc/local/agent-worklog.md)，以便使用不同 harness 的 Agent 同步工作进度。对于纳入版本控制的公开文档，项目改动后应及时提醒用户文档中哪些部分已经过时并提出修改意见，不要自行修改。

## Android 专用调试设备

- `1806aaaa` 是本项目专用的 Android 实体调试机。使用 ADB 时显式指定该设备（`adb -s 1806aaaa …`），不默认操作其他已连接设备。
- 该设备具备 root 权限。本项目调试确有需要时，可在该设备上使用 root；常规调试优先使用普通权限。
