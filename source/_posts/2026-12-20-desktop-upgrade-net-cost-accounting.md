---
title: 台式机升级的净支出核算：用实时比价决定换不换主板
date: 2026-12-20
tags:
  - blog
  - hardware
  - decision-making
categories: tech
excerpt: 用 pricecli MCP 拉取促销价与闲鱼行情，把换主板成本换算成扣除旧件回血后的净支出，在均衡与极简翻新间取舍。
---

## 升级目标与基线配置

本周主线在科研入组与论文阅读工具链上；与此同时，给台式机做一次局部翻新也被提上日程：清灰、补齐风扇与风道、换机箱，并升级 [Windows 11](https://www.microsoft.com/en-us/windows/windows-11)。核心大件（`i5-12400F`、`RTX 3060 Ti 8GB`、`金百达 DDR4 3600 32GB`、`铠侠 EXCERIA PLUS G3 2TB`、`西数 Blue SN570 1TB`、`长城 650W G6`、`利民 AX120R SE`）都保留，需要决策的是两件事：要不要顺便把主板从华硕 `PRIME H610M-A D4` 换成微星 `PRO B760M-A DDR4 II`，以及机箱换不换。

| 类别 | 现有配置 | 候选 |
|---|---|---|
| 处理器 | 12th Gen Intel Core i5-12400F（2.50 GHz） | 保留 |
| 内存 | 金百达银爵刃系列 DDR4 3600 32GB（海力士 CJR/DJR） | 保留 |
| 存储 | 铠侠 EXCERIA PLUS G3 2TB + 西数 Blue SN570 1TB | 保留 |
| 显卡 | NVIDIA GeForce RTX 3060 Ti（8 GB） | 保留 |
| 主板 | 华硕 PRIME H610M-A D4 | 微星 PRO B760M-A DDR4 II |
| 机箱 | 先马平台哥 M2 黑 | 君主 AIR 903 BASE 黑 |
| 散热 / 硅脂 | 利民 AX120R SE 青春版 | 硅脂换 利民 TF7 |

候选件不是拍脑袋选的。对照官方规格页，[华硕 PRIME H610M-A D4](https://www.asus.com/motherboards-components/motherboards/prime/prime-h610m-a-d4/techspec/) 的 `M.2_1` 为 PCIe 3.0 ×4、`M.2_2` 仅 PCIe 3.0 ×2，DDR4 最高 3200；而 [微星 PRO B760M-A DDR4 II](https://www.msi.com/Motherboard/PRO-B760M-A-DDR4-II/Specification) 的 `M.2_1`（直连 CPU）与 `M.2_2` 均为 PCIe 4.0 ×4，并支持 [XMP](https://www.intel.com/content/www/us/en/gaming/extreme-memory-profile-xmp.html)（Intel Extreme Memory Profile，内存厂商预置的频率、时序与电压档案）。也就是说，换板能同时解开第二条 NVMe SSD 的通道瓶颈和内存频率上限。

## 用 PriceCLI 实时比价，再算净支出

凭记忆估价很容易高估换主板的成本，又低估旧件的残值。这次用自建的 `PriceCLI` [MCP](https://modelcontextprotocol.io/)（Model Context Protocol，把外部数据与工具封装成标准接口供模型调用的协议）直接拉取各平台促销价与闲鱼实时二手行情（采集时间 2026-12-13）：

| 配件 | 渠道与实测行情（2026-12-13） | 说明 |
|---|---|---|
| 卖出旧板 华硕 PRIME H610M-A D4 | 闲鱼正常拆机挂牌 ¥240–¥288（27 条有效，中位 ¥320 含全新） | 个人自用带挡板保守按回血 ¥250 算 |
| 目标主板 微星 PRO B760M-A DDR4 II（普通无 WiFi） | 京东近期促销最低 ¥799；闲鱼个人在保拆机 ¥588–¥628 | 初代基本停产，目前现货/二手主流均为二代 `DDR4 II`；比 WiFi 版省 ¥80（`pricecli compare` 实测 ¥799 vs ¥879） |
| 硅脂 利民 TF7 2g | 京东近期促销 ¥5.89–¥6.9 | 够涂 2–3 次 |
| 风扇（若留旧箱）利民 TL-C12C 黑色 PWM | 京东近期促销 ¥14.1–¥15.9 / 把 | 3 把约 ¥45 |
| 机箱（若换新箱）君主 AIR 903 BASE 黑色 | 电商全新常价约 ¥280–¥330（以实时下单页为准） | 自带 3 把 140mm 无光 PWM 风扇，省去单买风扇费用 |

关键一步是把“换主板”换算成**净支出 = 目标件行情 − 旧件回血**：

```python
# 换主板净支出核算（单位：元）
old_board_recovery = 250      # 旧 H610M-A D4 二手保守回血
used_board = 599              # 闲鱼个人在保 B760M-A DDR4 II
new_board = 799               # 京东促销全新 B760M-A DDR4 II

print(f"闲鱼在保净支出: {used_board - old_board_recovery} 元")  # 349 元
print(f"全新净支出: {new_board - old_board_recovery} 元")      # 549 元
```

结论很直接：收闲鱼个人在保的 `B760M-A DDR4 II`（约 ¥580–¥610 包邮，需确认原装挡板、针脚完好、序列号在保，且支持微星个人送保），净支出约 **¥350**，落在“300–500 元值得换”的甜蜜区；买全新净支出约 ¥550，性价比略低。如果计划 1 年内换代平台，则不建议买全新 B760M。

## 两套方案、执行顺序与边界

把行情代进去后，取舍变成两条边界清晰的路线，核心大件全部保留：

| | 方案 A：一步到位均衡翻新 | 方案 B：极简低成本翻新 |
|---|---|---|
| 主板 | 收闲鱼个人在保 微星 PRO B760M-A DDR4 II（普通版，无 WiFi），目标价 ¥580–¥610 包邮，换下旧 H610M 出掉回血 | 不换主板：华硕 H610M-A D4 刷最新 BIOS，内存设 DDR4-3200 Gear 1（内存控制器与内存同频模式，延迟低于分频的 Gear 2） |
| 机箱 | 全新 君主 AIR 903 BASE 黑色，用原装前二后一 3 把 140mm 无光 PWM 风扇 | 同左 |
| 配套 | 利民 TF7 2g（约 ¥6）+ 气吹/毛刷 + 异丙醇棉片（约 ¥20）；旧网线只有 4 芯或损坏则加一根六类成品网线（约 ¥10） | 同左 |
| 预计支出 | 净支出约 ¥650–¥700 | 约 ¥310–¥360 |
| 适合 | 还要稳定跑 2–3 年（开发 + 轻量深度学习），一次解决主板带宽、内存频率、风道、静音与清灰便利性 | 把钱留给后续大显存显卡（16GB/24GB）或换代平台 |

执行顺序按“先零成本排查、再动手、最后调校验收”排成三步：

1. **零成本排查与基线记录（下单前，约 15 分钟）**：先解决 100 Mbps 有线限速——检查路由器接口是否千兆口、网线水晶头是否 8 芯全通，并在 Windows 设备管理器 → `Intel I219-V` → 高级 → 连接速度和双工模式确认设为“自动协商”，协商回 `1.0 Gbps` 即可。再用 [HWiNFO64](https://www.hwinfo.com/) 记录 10 分钟烤机或训练时的 CPU/GPU 温度、热点温度与风扇转速作为基线；显卡满载温度正常就不拆显卡换硅脂。
2. **清灰与装机迁移**：拆下 `利民 AX120R SE`，异丙醇擦净 CPU 顶盖与散热器底座后薄涂 `利民 TF7`；毛刷加气吹清理显卡鳍片与电源进风网，全程按住风扇叶片防止高速空转损毁轴承。换 `PRO B760M-A DDR4 II` 时，`铠侠 PLUS G3 2TB` 插直连 CPU 的 `M2_1`，`西数 SN570 1TB` 插 `M2_2`（PCIe 4.0 ×4 向下兼容 3.0 ×4，摆脱原 H610 的 3.0 ×2 限制）；两条内存插 `A2 / B2`（第 2、4 槽）组双通道；机箱按前二 140mm 进风 + 后一 140mm 排风走线。
3. **BIOS 调校与稳定性验收**：更新官网最新稳定 BIOS；换 B760M 后先开 XMP 3600 并检查能否稳跑 Gear 1，不稳就手动降到 3466 或 3200 Gear 1（通常优于 3600 Gear 2）；开启 `Above 4G Decoding` 和 [Resizable BAR](https://www.nvidia.com/en-us/geforce/news/geforce-rtx-30-series-resizable-bar-support/)（让 CPU 一次访问整块显存而非 256MB 窗口的 PCIe 特性），保持 `Intel Turbo Boost`，把 PWM 风扇曲线校准为 40°C 30% 起步、70°C 65%–75%；最后跑 20–30 分钟 TM5 或 [OCCT](https://www.ocbase.com/) 内存稳定性测试与 GPU 满载测试，确认无报错、温度与噪声明显下降，再把旧主板挂闲鱼出掉回血。

这套方案的边界也很清楚：所有价格都是 2026-12-13 的实测快照（闲鱼挂盘样本 27 条，二手件成色差异大），执行前需要重新拉一次实时页面；方案来自比价与规格核对，尚未实际装机，散热与稳定性收益要等执行后验收；它只适合“保留核心大件做局部翻新”，如果整机换代或大显存显卡是近期目标，方案 B 更合理。

## 参考资料

- [Intel XMP（Extreme Memory Profile）官方说明](https://www.intel.com/content/www/us/en/gaming/extreme-memory-profile-xmp.html)：XMP 档案如何解锁内存超频。
- [NVIDIA：GeForce RTX 30 Series Performance Accelerates With Resizable BAR Support](https://www.nvidia.com/en-us/geforce/news/geforce-rtx-30-series-resizable-bar-support/)：Resizable BAR 的作用与支持条件。
- [ASUS PRIME H610M-A D4 官方规格](https://www.asus.com/motherboards-components/motherboards/prime/prime-h610m-a-d4/techspec/)：现有主板 `M.2_1`（PCIe 3.0 ×4）与 `M.2_2`（PCIe 3.0 ×2）通道及内存规格来源。
- [MSI PRO B760M-A DDR4 II 官方规格](https://www.msi.com/Motherboard/PRO-B760M-A-DDR4-II/Specification)：候选主板两条 M.2 均为 PCIe 4.0 ×4 以及 XMP 内存支持的来源。
- [HWiNFO](https://www.hwinfo.com/) 与 [OCCT](https://www.ocbase.com/)：温度监控与烤机稳定性测试工具。
- [Model Context Protocol 官方文档](https://modelcontextprotocol.io/)：`PriceCLI` MCP 所遵循的协议说明。
