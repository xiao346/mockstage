# MockStage（幻影棚）— 完整需求分析、3D 架构设计与开发规范

> **英文开源项目名**：**MockStage**  
> **中文名**：**幻影棚**（副标题：**浏览器里的 3D 样机与电影级运镜大片工坊**）  
> **一句话定位**：100% 纯浏览器离线运行的开源 3D 硬件样机与动态宣传片工作室——免费跨平台平替 \$99+ 且仅限 macOS 的 **Rotato**。拖入一张普通截图或操作录屏，10 秒拍出带真实金属高光、物理影棚反射与电影级弹簧运镜的 **60fps 宣传视频、4K 透明底海报与 README 循环动图**。  
> **核心属性**：MIT 开源 · Windows / macOS / Linux 浏览器即开即用 · 0 字节上传 · 零水印 · 中英双语

---

## 1. 深度需求分析与 GitHub 爆火定位

### 1.1 为什么具备 GitHub 10k+ Star 爆款基因
* **精准暴击高价系统独占软件**：海外独立开发者与设计师圈爆火的 3D 样机视频工具 **Rotato 售价 \$99–\$150 且仅支持 macOS**，全球庞大的 Windows / Linux 开发者、设计师、产品经理、UP 主完全无法使用；而各类在线样机网站导出高清视频不仅按月收费、强加水印，还要求把未发布的新品截图/录屏上传到第三方服务器。
* **GitHub 实测超级蓝海**：目前 GitHub 上真正基于 WebGL/Three.js 实现实时 3D 设备样机 + 电影运镜视频离线导出的开源替代项目最高仅 **6 Star**，属于需求极旺但尚无明星霸主的黄金空位。
* **5 秒动图天然自来水**：在 GitHub README 或 X / B 站 / 小红书放一段 5 秒对比——左边是一张干巴巴的平面网页截图，右边瞬间变成「超薄金属笔记本在柔和影棚灯光下缓缓掀开屏幕、镜头俯冲推近细节」的苹果发布会级大片，任何开发者和创作者看到都会立刻点 Star 收藏。

### 1.2 目标用户全覆盖
1. **独立开发者 / 开源作者 / SaaS 创业者**：发 Product Hunt、GitHub README、X 宣传推文、官网首屏视频；
2. **UI/UX 设计师 / 前端工程师**：包装作品集、Dribbble / 小红书展示图、客户提案汇报 PPT（支持一键导出 4K 透明底 PNG 直接贴进 PPT）；
3. **自媒体 / 科技博主 / 职场人**：把普通手机录屏或网页操作包装成高质感立体特写镜头。

---

## 2. 完整功能需求规格

### 2.1 多模态屏幕贴图接入（图片 + 视频 + 现场录屏）
- **静态图片贴图**：支持拖放、文件选择或全局 `Ctrl+V` 粘贴 `PNG / JPG / WebP`，自动适配设备屏幕比例（提供 `Fill 铺满裁切` / `Contain 完整留边` / `自动取色背景填充` 三种适配模式）；
- **动态视频贴图**：支持拖入 `MP4 / WebM` 操作录屏文件，通过 `THREE.VideoTexture` 让 3D 手机或笔记本屏幕内部实时播放流畅操作画面，并与运镜时间轴精准同步；
- **内置屏幕现场录制直贴**：调用 `navigator.mediaDevices.getDisplayMedia()` 现场录制 5–15 秒网页或桌面操作，停录后自动贴入当前 3D 样机屏幕并套用电影运镜；
- **内置高颜值动态 Canvas 开箱示例画面**：使用离屏 Canvas 程序化生成精致的动态暗色仪表盘与移动端 App 界面贴图，访客打开网页 **0 素材准备** 即可立刻把玩所有 3D 样机、切换运镜并亲测导出。

### 2.2 纯代码参数化 PBR 3D 样机库（零外部版权模型依赖）
所有 3D 设备均采用高精度程序化几何体（圆角挤压 + 倒角法线平滑）与物理渲染材质（`MeshStandardMaterial` / `MeshPhysicalMaterial`）构建，包体极轻、无任何第三方 3D 模型版权隐患，支持机身配色一键切换（钛金属原色、深空黑、星光银、极昼白）：
1. **旗舰全面屏手机（Pro Phone）**：精密圆角钛金属中框、侧边按键细节、可选灵动岛 / 纯净全面屏、防眩光微反射玻璃表层；
2. **超薄金属笔记本（Pro Laptop）**：底座键盘区凹槽 + 触控板细节 + **独立铰链旋转轴屏幕盖（支持 `0° 闭合 ~ 135° 展开` 关键帧开合动画！）**；
3. **悬浮毛玻璃窗口（Floating Glass Card）**：最受 SaaS 与开源项目欢迎的立体圆角窗口（可选 macOS 顶栏三色圆点 / 纯净无框），带双层半透明磨砂玻璃背板与空间纵深感；
4. **双机同台组合（Laptop + Phone Duo）**：主笔记本 + 侧前方悬浮手机双贴图独立上传，一镜同时展示桌面端与移动端响应式作品。

### 2.3 电影级运镜预设 + 关键帧时间轴（Cinematic Camera Rig）
- **8 套一键大片运镜预设（点选即自动循环预览）**：
  1. `Keynote Reveal`（苹果发布会经典：笔记本从闭合缓缓掀开亮屏 + 镜头平滑推近）
  2. `Hero Orbit`（优雅大弧度悬浮环绕慢旋）
  3. `Isometric Dive`（等轴测高空俯视斜切推入核心细节特写）
  4. `Glide Pan`（近景浅景深丝滑横向扫屏，极适合展示代码与精细 UI）
  5. `Float & Breathe`（微幅失重悬浮呼吸循环，最适合做官网首屏无缝循环背景视频或 README GIF）
  6. `Dramatic Tilt-Up`（低角度仰拍抬升亮相）
  7. `Duo Spread`（双机模式下手机与笔记本交错展开分离）
  8. `Snap Showcase`（两段式快节奏弹簧定格切镜，适合短视频平台卡点）
- **自定义关键帧时间轴（Timeline Keyframe Editor）**：
  - 支持设置总时长（`2s ~ 12s`）；
  - 可在时间轴任意时刻添加/移动/删除关键帧，记录**相机位置、观察目标点、FOV、设备三维姿态四元数、笔记本盖开合角度**；
  - 支持 4 种专业缓动曲线：`Ease Out Cubic`、`Ease In-Out Quint`、`Cinematic Spring（阻尼弹簧）`、`Linear`。

### 2.4 虚拟物理影棚灯光与舞台空间（Virtual Photo Studio）
- **零外部文件的程序化 HDR 棚灯环境反射**：通过 `THREE.PMREMGenerator` 动态烘焙虚拟柔光箱（Softbox）环境贴图，让金属边框和玻璃屏幕呈现出逼真的高光渐变反射，无需加载数兆外部 `.hdr` 资源；
- **三点灯光与阴影控制**：可调主光方位角、轮廓光冷暖色调、屏幕自发光亮度、以及底部柔和接触阴影（Contact Shadow 强度与模糊度）；
- **舞台背景与 3D 纵深标题层**：
  - 内置多套高级克制的纯色、建筑径向光晕与双色渐变舞台背景，并支持**一键透明背景（Alpha Transparent）**；
  - 可选开启 **3D 背景大字标题层**（文字悬浮于 3D 样机后方，机身旋转时产生真实的前后空间遮挡关系，大片感瞬间拉满）；
- **多平台画幅一键切换**：`16:9`（官网/B站/YouTube）、`9:16`（小红书/抖音/Reels）、`1:1`（X/方形卡片）、`4:5`（社媒竖图）。

### 2.5 三合一无水印离线导出引擎
1. **60fps 高清视频导出（WebM，支持 1080p / 2K 及透明通道 Alpha 视频）**：高码率本地编码，带实时渲染进度条；
2. **4K 超清渲染海报导出（PNG）**：一键以超采样分辨率离屏渲染单帧高清大图，支持透明底直出（免抠图直接拖入 PPT / Figma）；
3. **高清循环 GIF 导出（专供 GitHub README）**：内置轻量纯 TypeScript GIF89a 量化编码器，按固定时间步长逐帧离屏抓取，确保在任何配置电脑上导出的动图都帧率均匀、严丝合缝循环。

---

## 3. 核心 3D 工程架构与严格开发规范

### 3.1 技术栈与分层架构
- **极简依赖**：`react`, `react-dom`, `three`, `@types/three`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `vite`, `typescript`。
- **核心设计原则**：直接使用原生 `Three.js` 编写与 React 彻底解耦的 `StudioEngine` 渲染内核（不引入厚重的二次包装库），既能精确掌控每一帧离屏固定步长导出，又能做到极小打包体积与零显存泄漏。

```text
mockstage/
├── index.html                        # 字体预加载 + color-scheme 防闪烁脚本
├── vite.config.ts
├── package.json
├── README.md                         # 中英双语 GitHub 爆款 README
├── LICENSE                           # MIT
└── src/
    ├── main.tsx
    ├── index.css                     # light-dark() 精密影棚设计令牌、焦点与动效降级规范
    ├── App.tsx                       # 顶层影棚工作台状态、快捷键与全局 Ctrl+V 贴图监听
    ├── i18n/
    │   └── copy.ts                   # 完整中文/英文双语词典
    ├── studio/
    │   ├── schema.ts                 # 强类型场景配置、样机参数、关键帧与导出配置模型
    │   ├── StudioEngine.ts           # Three.js 核心场景、PMREM 虚拟柔光箱、相机与渲染循环管理
    │   ├── devices/
    │   │   ├── buildPhone.ts         # 参数化旗舰手机 PBR 几何与材质生成器
    │   │   ├── buildLaptop.ts        # 带可动铰链轴的超薄笔记本 PBR 生成器
    │   │   └── buildGlassWindow.ts   # 悬浮毛玻璃浏览器/应用窗口生成器
    │   ├── animation/
    │   │   ├── easing.ts             # 贝塞尔与临界阻尼弹簧缓动纯函数
    │   │   ├── interpolator.ts       # 基于 Quaternion.slerp 的无死锁关键帧插值器
    │   │   └── presets.ts            # 8 套电影级运镜预设定义
    │   ├── textures/
    │   │   ├── sampleScreens.ts      # 离屏 Canvas 生成的高颜值开箱示例屏幕贴图（桌面+手机）
    │   │   └── screenCapture.ts      # getDisplayMedia 现场录屏直转 VideoTexture
    │   └── dispose.ts                # 严格的递归 Geometry / Material / Texture 显存释放工具
    ├── export/
    │   ├── pngExporter.ts            # 4K 超采样单帧离屏渲染导出（支持透明底）
    │   ├── videoExporter.ts          # 60fps 高码率 WebM 视频录制导出引擎
    │   └── gifExporter.ts            # 纯 TS GIF89a 逐帧确定性步进编码器
    └── components/
        ├── TopBar.tsx                # 品牌、上传贴图/现场录屏、样机切换、画幅选择、导出按钮、中/EN、主题
        ├── PresetRail.tsx            # 左侧 8 大电影运镜预设与机身配色快速面板
        ├── ViewportStage.tsx         # 中央自适应画幅 3D 实时交互视口（支持鼠标轨道微调取景）
        ├── TimelineBar.tsx           # 底部时间轴（播放/暂停、循环、关键帧打点/拖拽、时长与缓动选择）
        ├── InspectorPanel.tsx        # 右侧属性检查器（贴图适配、灯光角度、阴影、背景与 3D 空间大字标题）
        └── ExportDialog.tsx          # 原生 <dialog> 三合一导出中心（分辨率/帧率/透明底设置 + 实时进度）
```

### 3.2 强制工程与图形学红线
1. **严禁欧拉角直接线性插值**：两个关键帧之间的三维旋转插值**必须全部转换至 `THREE.Quaternion` 并调用 `.slerp()`**，从根源上消灭翻滚抽搐与万向节死锁（Gimbal Lock）；
2. **屏幕贴图色彩失真防护**：所有用户上传的截图与视频纹理必须显式设置 `texture.colorSpace = THREE.SRGBColorSpace` 与最大各向异性过滤 `anisotropy`，并且屏幕自发光面不受灰暗环境阴影污染，确保 UI 还原清晰锐利、色彩分毫不差；
3. **确定性离线步进渲染**：导出 GIF 与 4K PNG 时必须暂停实时 `requestAnimationFrame`，由导出器按精确时间戳 `t = frameIdx / fps` 驱动 `interpolator` 更新场景并调用 `renderer.render()`，保证任何机器导出均 100% 稳定丝滑；
4. **GPU 显存零泄漏**：每次切换样机、替换贴图或卸载组件，必须经 `dispose.ts` 完整释放旧 GPU 资源；
5. **TypeScript 与 UI 规范**：
   - `strict: true`，零 `any`；
   - 写 UI 前先运行 `modern-web-guidance` 检索最佳实践，严格遵循 `gemini-frontend-design`：开屏即全视口精密暗色影棚工作台（无营销横幅）、`Plus Jakarta Sans` + `JetBrains Mono` 双字体 3 档字号、原生 `<dialog>`、零装饰性无交互芯片/眉标、支持 `prefers-reduced-motion`。

---

## 4. 五阶段实施计划与严苛验收标准

1. **Phase 1：Three.js 影棚内核 + 参数化 PBR 3D 样机库**
   - 完成 `StudioEngine.ts`、PMREM 虚拟棚灯环境、接触软阴影，以及手机 / 可掀盖笔记本 / 毛玻璃窗 / 双机组合 4 套高精度 PBR 模型与开箱动态贴图；
   - **验收**：屏幕色彩精准清晰，金属倒角反光细腻，切换模型 `renderer.info.memory` 几何与纹理计数无泄漏增长。
2. **Phase 2：四元数关键帧动画引擎 + 8 套电影运镜预设**
   - 完成 `easing.ts`、`interpolator.ts`、`presets.ts` 与底部关键帧时间轴 `TimelineBar.tsx`；
   - **验收**：自动化测试验证四元数插值单位模长与平滑度；8 套预设（含笔记本掀盖推近）播放如丝般顺滑。
3. **Phase 3：全套影棚工作台 UI + 多模态贴图（图片/视频/现场录屏）**
   - 完成三栏影棚布局、全局 `Ctrl+V` 贴图、视频贴图同步、现场录屏直贴、3D 背景空间标题层与多画幅（`16:9` / `9:16` / `1:1` / 透明底）切换。
4. **Phase 4：三合一无水印离线导出（4K PNG + 60fps WebM + 循环 GIF）**
   - 完成 `ExportDialog.tsx` 及三大导出器；
   - **验收**：实测导出 4K 透明底 PNG、60fps 视频、循环 GIF 均图像完整、无黑帧、无拉伸变形。
5. **Phase 5：真机多视口视觉审查与 GitHub 开源套件**
   - 通过 `tsc --noEmit` 与 `npm run build` 零错误；
   - 启动本地服务在真实浏览器测试全流程，截图检查桌面端与移动端视口，撰写中英双语爆款 `README.md` 与 `MIT LICENSE`。

---

## 5. GitHub 爆火发布策略
- **README 首屏**：`Open-source browser-based Rotato alternative — Turn flat screenshots & screen recordings into 60fps 3D product reveal videos and 4K transparent mockups in 10 seconds. 100% local.`
- 置顶放一张由 **MockStage 自己导出的“笔记本缓缓掀开亮屏 + 镜头俯冲特写”高清循环 GIF**；
- 首发渠道：Hacker News (`Show HN`)、Product Hunt、Reddit (`r/webdev`, `r/SideProject`, `r/indiehackers`, `r/UI_Design`)、V2EX 分享创造、阮一峰周刊、X / 小红书 / B 站。
