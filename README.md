# 雁鸣尸潮 | YANMING · AFTER DUSK

基于**湖南工学院（酃湖校区）**校园场景打造的开源单人第一人称 3D 生存射击游戏（零外部游戏引擎依赖，自研 WebGL 2 渲染器 + Windows 原生 WebView2 单文件桌面客户端）。

> 本作中的剧情、感染者与撤离任务均为虚构创作；三栋可进入建筑的室内布局按玩法设计，无真实楼层图纸依据。

![游戏封面](screenshots/cover.jpg)

---

## 快速下载游玩（推荐）

前往右侧 **[Releases 页面](https://github.com/liulll00009/yanming-after-dusk/releases/latest)** 下载：

1. **Windows 单文件桌面版（推荐，免浏览器，约 6.55 MB）**：
   - 下载 `YanmingAfterDusk-Win64.exe`（或解压 `YanmingAfterDusk-Win64.zip` 运行 `雁鸣尸潮.exe`），**双击即可开玩**；
   - 无需打开浏览器、无需启动本地服务器、无地址栏/标签页干扰；
   - 基于 Win32 Raw Input (`WM_INPUT`) 与 `ClipCursor` 实现原生 **360° 无限水平视角旋转**（无浏览器 `file://` 锁定限制与 `Esc` 1.25s 冷却）；
   - 支持 `F11` 无边框全屏、主菜单一键退出与本地持久化存档（`%LOCALAPPDATA%\YanmingAfterDusk`）。
2. **离线网页版（跨平台备用）**：
   - 下载并解压 `YanmingAfterDusk-Web.zip`，Windows 下双击 `启动游戏.bat`（自动通过本地 `127.0.0.1` 启动，支持浏览器原生 Pointer Lock），或直接用新版 Edge / Chrome 打开 `雁鸣尸潮.html`（内置 `file://` 屏幕边缘连续 360° 转向回退）。

---

## 游戏特色

- **湖南工学院校园与三栋双层可入内建筑**：
  - 完整室外酃湖校区地标（南门、雁鸣湖圆台、图书馆广场、北区田径场等）与实时天气/黄昏大气雾效；
  - 开放 **图书馆**（借阅大厅、中庭、书架区、阅览厅与二层回廊）、**综合教学大楼**（教室、204 计算机房与中央走廊）、**学术报告厅**（一层阶梯讲台座席与二层导播观礼台）三栋无缝室内外双层建筑。
- **双游玩模式**：
  - **校园撤离（剧情四阶段）**：南门出发 → 雁鸣湖圆台启动中继站 → 图书馆二层重启应急广播 → 教学大楼 204 机房上传坐标 → 北区田径场坚守撤离 22 秒；校园内散落 6 处应急终端可供交互读取日志并领取补给。
  - **无尽守夜**：可选图书馆广场、图书馆北门、教学大楼南门或学术报告厅南门开局，迎战逐波增强的尸潮与每 3 波出现的**变异重甲感染者 Boss**。
- **三把主武器与近战推击**：
  - `1` 突击步枪、`2` 霰弹枪（逐发装填，随时开火打断）、`3` 精准步枪（2.6× 高倍光学开镜、穿透重甲）；
  - `V` / `Q` 近战推击击退贴脸感染者并打断攻击；支持 3D 弹道曳光、爆头连击与 3D 立体声听声辨位。
- **室内外立体导航与多档画质**：
  - 14 套预热 16 骨骼感染者模型（游荡者、疾行者、重甲感染者、变异重甲），支持绕开家具与跨层楼梯追击；
  - 实心墙体/书架/楼板精确 3D 射线阻挡；支持“原生 / 高 / 均衡 / 流畅”四档渲染分辨率，设置与最高分自动本地保存。

---

## 实机截图

| 南门实机画面 | 雁鸣湖实机画面 |
| :---: | :---: |
| ![南门实机画面](screenshots/south-gate.jpg) | ![雁鸣湖实机画面](screenshots/yanming-lake.jpg) |

| 图书馆遭遇战 | 图书馆二层 |
| :---: | :---: |
| ![图书馆遭遇战](screenshots/library-combat.jpg) | ![图书馆二层](screenshots/library-2f.jpg) |

| 教学楼机房 | 精准步枪开镜 |
| :---: | :---: |
| ![教学楼机房](screenshots/teaching-lab.jpg) | ![精准步枪开镜](screenshots/dmr-scope.jpg) |

| 学术报告厅一层 | 学术报告厅二层 |
| :---: | :---: |
| ![学术报告厅一层](screenshots/auditorium-1f.jpg) | ![学术报告厅二层](screenshots/auditorium-2f.jpg) |

---

## 操作说明

| 按键 | 功能 |
| :--- | :--- |
| `W` `A` `S` `D` | 移动 |
| `Shift` | 冲刺 |
| 鼠标移动 | 360° 视角转向（桌面版原生 Raw Input 锁定） |
| 鼠标左键 / 右键 | 射击 / 瞄准开镜 |
| `1` / `2` / `3` 或滚轮 | 切换突击步枪 / 霰弹枪 / 精准步枪 |
| `R` | 装填弹药（霰弹枪支持开火打断逐发装填） |
| `V` / `Q` | 近战推击 |
| `E` | 应急终端交互与领取补给 |
| `F` | 战术手电筒 |
| `M` | 全屏战术地图（室内可按 `1`/`2` 切换楼层，`Tab` 切换全校总图） |
| `P` / `Esc` | 暂停 / 恢复游戏与调整设置 |
| `F11` | 切换全屏（桌面版原生无边框全屏） |

---

## 目录结构

```text
yanming-after-dusk/
├── game/                   # WebGL 2 游戏核心与资源
│   ├── index.html          # HUD / 菜单 / 打包模板
│   ├── engine.js           # 自研 WebGL 2 渲染器、光照、室内雾效与 3D 立体声音频
│   ├── models.js           # 武器、弹道曳光、场景与交互道具建模
│   ├── indoors.js          # 图书馆 / 教学大楼 / 学术报告厅双层室内与碰撞寻路
│   ├── infected.js         # 16 骨骼感染者模型、动画与变异重甲 Boss
│   ├── game.js             # 战斗系统、撤离/守夜逻辑、AI 追击与终端日志
│   ├── ui.js               # 交互、鼠标控制、桌面端宿主桥接与本地存档
│   ├── meta.json / data.b64# 预处理的校园场景几何与导航数据
│   ├── build.py            # 纯 Python 标准库构建单文件 HTML
│   ├── 启动游戏.bat         # Windows 网页版一键本地 HTTP 启动脚本
│   └── verify_*.cjs / *.py # 自动化逻辑、浏览器与鼠标锁定回归测试
├── desktop/                # Windows 单文件免浏览器桌面端外壳
│   ├── Program.cs          # WinForms + WebView2 虚拟主机 + Win32 Raw Input 捕获
│   ├── build_exe.py        # 一键拉取 WebView2 SDK 并用系统 csc.exe 编译单文件 .exe
│   ├── make_icon.py        # 多分辨率 app.ico 图标生成脚本
│   └── app.ico             # 六边形校徽应用图标
└── screenshots/            # 游戏实机截图
```

---

## 从源码构建

### 1. 构建单文件离线网页版（跨平台，仅需 Python 3）

```bash
python game/build.py
```

输出文件：`outputs/雁鸣尸潮/雁鸣尸潮.html`。

### 2. 构建 Windows 单文件桌面版 `雁鸣尸潮.exe`

前置要求：Windows 10/11（系统自带 `.NET Framework 4.8` `csc.exe` 与 Microsoft Edge WebView2 Runtime）+ Python 3。

```bash
python desktop/build_exe.py
```

脚本会自动：
1. 调用 `game/build.py` 生成最新游戏本体并 Gzip 压缩内嵌；
2. 若本地未缓存 `Microsoft.Web.WebView2` NuGet 包，自动下载并解压至 `desktop/sdk/pkg`；
3. 调用 `.NET Framework 4.8` 的 `csc.exe` 编译输出单文件可执行程序 `outputs/雁鸣尸潮/雁鸣尸潮.exe`。

### 3. 运行自动化校验

```bash
# 核心寻路、室内遮挡、武器与四阶段撤离逻辑校验（需 Node.js）
node game/verify_all.cjs
```

---

## 数据与致谢

- 校园道路与地图轮廓数据 © OpenStreetMap contributors · [ODbL 1.0](https://www.openstreetmap.org/copyright)
- 校名字形参考湖南工学院官网标识
