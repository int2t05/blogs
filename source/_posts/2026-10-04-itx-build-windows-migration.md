---
title: ITX 小主机组装与 Windows 迁移实录
date: 2026-10-04
tags:
  - blog
  - hardware
  - windows
categories: tech
excerpt: ITX 小主机从 Rufus 烧录到精简版 Win10 落地：大件好装，功夫在 pin 脚和走线；精简系统是权衡出来的方案，不是妥协。
---

## 本周主线

给新装的 ITX 主机走完"组装 + 装系统"全程，同时推进两条软件线：日报系统加"标记已读"，完成 MNIST 深度学习作业并验证 Claude 技能按需加载。

ITX 主机：小主板 + 小机箱组成的迷你台式机。空间紧、配置有限，每一步都比标准机箱多些讲究。

## 深入：从 Rufus 到精简版 Win10

### 装系统：工具链先行

第一步不是动手装机，而是备齐工具链：

```mermaid
flowchart LR
    A[Windows ISO 镜像] -- Rufus 烧录 --> B[U 盘启动盘]
    B --> C[ITX 主机安装 Windows]
```

Rufus 是开源的镜像写盘工具，把 ISO 镜像写进 U 盘做成启动安装盘。先备齐镜像、工具、U 盘，比边装边找省事得多。

### 选系统：精简版是权衡

ITX 配置有限，完整版 Windows 的冗余组件是负担。选了 Win10 X-Lite 22H2 Pro v6——社区维护的 Windows 10 精简版。

这是明确的交换：**省下的内存和磁盘开销**，换**牺牲部分兼容性与官方更新**。对用途明确的自用小主机，划算。

### 装机：功夫在 pin 脚和走线

大件（主板、电源）就位后，一半工作量在细节：

- 电源线与各接口的 pin 脚（插针）逐一对清，插错轻则点不亮，重则烧件。
- 螺丝分类，电动螺丝刀提效。
- 对照机箱结构定走线与安装顺序。

```mermaid
flowchart LR
    A[大件就位] --> B[pin 脚核对]
    B --> C[走线与固定]
    C --> D[组装完成]
```

硬件和写代码一样：顺序对了就不返工。

## 软件线与沉淀

一句话带过：

- **日报系统**：加"标记已读"，进入调试收尾。停电打断装机那天，软件线照常——多线并行抗干扰。
- **深度学习作业**：MNIST 全量就绪（60000 train + 10000 test），写绘图代码前先加载 dataviz 技能，作业完成。

沉淀：

1. **先备齐工具链再动手。**
2. **精简系统是权衡**：先定用途边界，再决定砍什么留什么。
3. **agent 在正确时机加载正确技能，产出质量明显更好。**

### 参考资料

- [Rufus（GitHub）](https://github.com/pbatard/rufus)
- [Windows 10 官方下载](https://www.microsoft.com/software-download/windows10)
- [Claude Code 技能文档](https://docs.anthropic.com/en/docs/claude-code/skills)
- [MNIST 数据集](https://paperswithcode.com/dataset/mnist)
