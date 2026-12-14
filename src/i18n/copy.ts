import {
  AspectRatioId,
  BackgroundStyleId,
  DeviceFinish,
  DeviceType,
  EasingType,
  Language,
  RimTone,
  TextureFitMode,
} from '../studio/schema';

export interface StudioCopy {
  brandName: string;
  devices: Record<DeviceType, string>;
  finishes: Record<DeviceFinish, string>;
  uploadMedia: string;
  recordScreen: string;
  stopRecording: string;
  recordingActive: string;
  exportCta: string;
  saveProject: string;
  loadProject: string;
  switchLanguage: string;
  switchThemeToLight: string;
  switchThemeToDark: string;
  presetsHeading: string;
  customMovesHeading: string;
  newCustomMove: string;
  saveCurrentMove: string;
  customMovePlaceholder: string;
  customActiveLabel: string;
  customActiveSummary: string;
  customEmptyHint: string;
  deleteCustomMove: string;
  recordCameraMove: string;
  stopCameraMove: string;
  recordingCameraHint: string;
  customStageHint: string;
  autoKeyLabel: string;
  finishHeading: string;
  deviceControlsHeading: string;
  lidAngleLabel: string;
  dynamicIslandLabel: string;
  windowControlsLabel: string;
  presets: Record<string, { name: string; summary: string }>;
  resetCamera: string;
  dropHint: string;
  dropActive: string;
  play: string;
  pause: string;
  loop: string;
  jumpStart: string;
  undo: string;
  redo: string;
  durationLabel: string;
  easingLabel: string;
  easings: Record<EasingType, string>;
  addKeyframe: string;
  updateKeyframe: string;
  deleteKeyframe: string;
  inspectorTabs: {
    screen: string;
    pose: string;
    studio: string;
    backdrop: string;
  };
  primaryScreenLabel: string;
  secondaryScreenLabel: string;
  sampleActive: string;
  replaceFile: string;
  resetSample: string;
  pasteShortcutHint: string;
  trimHeading: string;
  trimStartLabel: string;
  trimEndLabel: string;
  fitModeLabel: string;
  fitModes: Record<TextureFitMode, string>;
  screenBrightnessLabel: string;
  poseHeading: string;
  posePitchLabel: string;
  poseYawLabel: string;
  poseRollLabel: string;
  posePosXLabel: string;
  posePosYLabel: string;
  posePosZLabel: string;
  poseFovLabel: string;
  poseCameraRollLabel: string;
  poseSpreadLabel: string;
  poseReset: string;
  aaQualityLabel: string;
  aaModes: {
    ultra: string;
    standard: string;
  };
  keyAzimuthLabel: string;
  keyElevationLabel: string;
  keyIntensityLabel: string;
  rimToneLabel: string;
  rimTones: Record<RimTone, string>;
  rimIntensityLabel: string;
  softboxReflectionLabel: string;
  shadowOpacityLabel: string;
  shadowSoftnessLabel: string;
  aspectRatioLabel: string;
  stageBackgroundLabel: string;
  backgrounds: Record<BackgroundStyleId, string>;
  backdropTextHeading: string;
  backdropTextEnable: string;
  backdropHeadlineLabel: string;
  backdropSublineLabel: string;
  backdropColorLabel: string;
  backdropOpacityLabel: string;
  backdropScaleLabel: string;
  backdropYOffsetLabel: string;
  exportDialogTitle: string;
  exportClose: string;
  exportCards: {
    video: { label: string; noteMp4: string; noteWebm: string };
    png: { label: string; note: string };
    gif: { label: string; note: string };
  };
  videoContainerLabel: string;
  mp4Label: string;
  webmLabel: string;
  motionBlurLabel: string;
  alphaWebmNote: string;
  resolutionLabel: string;
  frameRateLabel: string;
  bitrateLabel: string;
  gifWidthLabel: string;
  transparentBgLabel: string;
  posterTimeLabel: string;
  startExport: string;
  cancelExport: string;
  downloadFile: string;
  exportPhases: {
    preparing: string;
    rendering: string;
    encoding: string;
    done: string;
  };
  mobileTabs: {
    presets: string;
    stage: string;
    timeline: string;
    inspector: string;
  };
  toasts: {
    mediaLoaded: string;
    mediaError: string;
    captureAttached: string;
    captureUnsupported: string;
    captureFailed: string;
    keyframeAdded: string;
    keyframeUpdated: string;
    keyframeMinGuard: string;
    projectSaved: string;
    projectLoaded: string;
    projectInvalid: string;
    customPresetSaved: string;
    customPresetDeleted: string;
    customMoveStarted: string;
    cameraMoveRecorded: string;
    keyframeAutoSaved: string;
    exportDone: string;
    exportFailed: string;
  };
  landing: {
    nav: {
      cameraCraft: string;
      capabilities: string;
      privacy: string;
      github: string;
      githubAria: string;
      enterStudio: string;
    };
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    heroGithubCta: string;
    pausePreview: string;
    playPreview: string;
    showcaseAriaLabel: string;
    dragHint: string;
    deviceGroupLabel: string;
    finishGroupLabel: string;
    cameraHeading: string;
    cameraBody: string;
    startWithMove: string;
    cameraModes: {
      id: string;
      presetId?: string;
      startCustom?: boolean;
      recommendedDevice?: 'laptop' | 'phone' | 'duo';
      title: string;
      summary: string;
      metricLabel: string;
      pathD: string;
      camX: number;
      camY: number;
      targetX: number;
      targetY: number;
    }[];
    craftHeading: string;
    craftItems: {
      id: string;
      title: string;
      body: string;
    }[];
    closingHeading: string;
    closingCta: string;
    footerNote: string;
    footerGithub: string;
    footerLicense: string;
    backToHome: string;
  };
}

export const COPY: Record<Language, StudioCopy> = {
  en: {
    brandName: 'MockStage',
    devices: {
      laptop: 'Laptop',
      phone: 'Phone',
      display: 'Display',
      tablet: 'Tablet',
      glass: 'Glass',
      duo: 'Duo',
    },
    finishes: {
      titanium: 'Natural Titanium',
      obsidian: 'Space Black',
      silver: 'Starlight Silver',
      white: 'Polar White',
    },
    uploadMedia: 'Upload',
    recordScreen: 'Record',
    stopRecording: 'Stop',
    recordingActive: 'Recording display',
    exportCta: 'Export',
    saveProject: 'Save project (.mockstage.json)',
    loadProject: 'Load project (.mockstage.json)',
    switchLanguage: 'Switch to Chinese',
    switchThemeToLight: 'Switch to light studio theme',
    switchThemeToDark: 'Switch to dark studio theme',
    presetsHeading: 'Camera presets',
    customMovesHeading: 'Custom camera moves',
    newCustomMove: 'New custom',
    saveCurrentMove: 'Save current',
    customMovePlaceholder: 'Name this camera move...',
    customActiveLabel: 'Custom sequence',
    customActiveSummary: 'Unsaved custom rig. Save below to reuse anytime.',
    customEmptyHint: 'Create a custom move or tweak keyframes, then save to keep it here.',
    deleteCustomMove: 'Delete custom move',
    recordCameraMove: 'Record move',
    stopCameraMove: 'Stop & apply',
    recordingCameraHint: 'Drag to rotate · Scroll to zoom · Right-drag to pan',
    customStageHint: 'Drag & zoom anywhere on the timeline — auto-saved to current time',
    autoKeyLabel: 'Auto-key',
    finishHeading: 'Hardware finish',
    deviceControlsHeading: 'Device mechanics',
    lidAngleLabel: 'Lid angle',
    dynamicIslandLabel: 'Dynamic Island',
    windowControlsLabel: 'Window titlebar',
    presets: {
      'keynote-reveal': {
        name: 'Keynote Reveal',
        summary: 'Side-profile crane lift as lid opens with telephoto lock.',
      },
      'hero-orbit': {
        name: 'Hero Orbit',
        summary: 'Continuous spline arc sweeping studio highlights across bezels.',
      },
      'isometric-dive': {
        name: 'Isometric Dive',
        summary: 'High aerial establish diving smoothly into angled close-up.',
      },
      'glide-pan': {
        name: 'Glide Pan',
        summary: 'Telephoto macro slider glide with subtle counter-roll.',
      },
      'float-breathe': {
        name: 'Float & Breathe',
        summary: 'Zero-hitch periodic figure-8 loop for hero sections and GIFs.',
      },
      'dramatic-tilt-up': {
        name: 'Dramatic Tilt-Up',
        summary: 'Low-angle rim reveal rising along an S-curve with spring settle.',
      },
      'duo-spread': {
        name: 'Duo Spread',
        summary: 'Tight laptop intro pulling back as phone fans into frame.',
      },
      'snap-showcase': {
        name: 'Snap Showcase',
        summary: 'Speed-ramped prime cuts with damped spring holds.',
      },
    },
    resetCamera: 'Reset camera',
    dropHint: 'Drop PNG, JPG, WebP, MP4, or WebM onto stage',
    dropActive: 'Release to apply media to active 3D screen',
    play: 'Play',
    pause: 'Pause',
    loop: 'Loop',
    jumpStart: 'Jump to start',
    undo: 'Undo (Ctrl+Z)',
    redo: 'Redo (Ctrl+Y)',
    durationLabel: 'Duration',
    easingLabel: 'Segment easing',
    easings: {
      expoOut: 'Keynote Expo Out',
      cinemaGlide: 'Cinema Glide',
      speedRamp: 'Editor Speed Ramp',
      easeOutCubic: 'Ease Out Cubic',
      easeInOutQuint: 'Ease In-Out Quint',
      spring: 'Cinematic Spring',
      linear: 'Linear',
    },
    addKeyframe: 'Add keyframe',
    updateKeyframe: 'Update camera',
    deleteKeyframe: 'Delete',
    inspectorTabs: {
      screen: 'Screen',
      pose: 'Pose',
      studio: 'Studio',
      backdrop: 'Backdrop',
    },
    primaryScreenLabel: 'Primary screen',
    secondaryScreenLabel: 'Phone screen',
    sampleActive: 'Interactive sample UI active',
    replaceFile: 'Choose file',
    resetSample: 'Use sample',
    pasteShortcutHint: 'Tip: Press Ctrl+V anywhere to paste a clipboard screenshot.',
    trimHeading: 'Video clip trim',
    trimStartLabel: 'Start',
    trimEndLabel: 'End',
    fitModeLabel: 'Fit mode',
    fitModes: {
      fill: 'Fill crop',
      contain: 'Contain',
      'smart-fill': 'Auto edge fill',
    },
    screenBrightnessLabel: 'Screen luminance',
    poseHeading: 'Selected keyframe pose',
    posePitchLabel: 'Pitch (X)',
    poseYawLabel: 'Yaw (Y)',
    poseRollLabel: 'Roll (Z)',
    posePosXLabel: 'Position X',
    posePosYLabel: 'Position Y',
    posePosZLabel: 'Position Z',
    poseFovLabel: 'Camera FOV',
    poseCameraRollLabel: 'Camera roll',
    poseSpreadLabel: 'Duo spread',
    poseReset: 'Reset rotation',
    aaQualityLabel: 'Anti-aliasing',
    aaModes: {
      ultra: 'Ultra 2x SSAA',
      standard: 'Standard MSAA',
    },
    keyAzimuthLabel: 'Key light azimuth',
    keyElevationLabel: 'Key light elevation',
    keyIntensityLabel: 'Key intensity',
    rimToneLabel: 'Rim light tone',
    rimTones: {
      cool: 'Studio Cool',
      warm: 'Tungsten Warm',
      neutral: 'Daylight Neutral',
      violet: 'Ultraviolet',
    },
    rimIntensityLabel: 'Rim intensity',
    softboxReflectionLabel: 'Softbox reflection',
    shadowOpacityLabel: 'Contact shadow',
    shadowSoftnessLabel: 'Shadow spread',
    aspectRatioLabel: 'Aspect ratio',
    stageBackgroundLabel: 'Stage background',
    backgrounds: {
      'obsidian-glow': 'Obsidian Glow',
      'studio-slate': 'Studio Slate',
      'midnight-indigo': 'Midnight Indigo',
      'arctic-silver': 'Arctic Silver',
      'warm-ivory': 'Warm Ivory',
      'cobalt-dusk': 'Cobalt Dusk',
      transparent: 'Transparent Alpha',
    },
    backdropTextHeading: '3D spatial headline',
    backdropTextEnable: 'Show behind device',
    backdropHeadlineLabel: 'Headline',
    backdropSublineLabel: 'Subline',
    backdropColorLabel: 'Text color',
    backdropOpacityLabel: 'Opacity',
    backdropScaleLabel: 'Scale',
    backdropYOffsetLabel: 'Vertical offset',
    exportDialogTitle: 'Export render',
    exportClose: 'Close export dialog',
    exportCards: {
      video: {
        label: '60fps Video',
        noteMp4: 'Hardware-accelerated WebCodecs H.264 MP4 encoded locally.',
        noteWebm: 'High-bitrate local WebM video with alpha channel support.',
      },
      png: {
        label: '4K Poster',
        note: 'Supersampled still frame PNG ready for Figma or decks.',
      },
      gif: {
        label: 'README GIF',
        note: 'Off-thread Worker GIF89a loop for GitHub READMEs.',
      },
    },
    videoContainerLabel: 'Container',
    mp4Label: 'MP4 (H.264)',
    webmLabel: 'WebM (VP9)',
    motionBlurLabel: 'Cinematic shutter motion blur (4x sub-frames)',
    alphaWebmNote: 'Alpha transparency uses WebM (VP9) automatically.',
    resolutionLabel: 'Resolution',
    frameRateLabel: 'Frame rate',
    bitrateLabel: 'Video bitrate',
    gifWidthLabel: 'GIF width',
    transparentBgLabel: 'Transparent background (Alpha)',
    posterTimeLabel: 'Capture frame position',
    startExport: 'Render and export',
    cancelExport: 'Cancel',
    downloadFile: 'Download file',
    exportPhases: {
      preparing: 'Preparing offscreen pipeline',
      rendering: 'Rendering frames',
      encoding: 'Encoding output',
      done: 'Render complete',
    },
    mobileTabs: {
      presets: 'Presets',
      stage: 'Stage',
      timeline: 'Timeline',
      inspector: 'Inspector',
    },
    toasts: {
      mediaLoaded: 'Screen media updated',
      mediaError: 'Could not read that media file',
      captureAttached: 'Screen recording applied to 3D device',
      captureUnsupported: 'Display capture is unavailable in this browser',
      captureFailed: 'Screen recording was cancelled or failed',
      keyframeAdded: 'Keyframe added at playhead',
      keyframeUpdated: 'Keyframe camera updated',
      keyframeMinGuard: 'At least two keyframes are required',
      projectSaved: 'Project snapshot downloaded',
      projectLoaded: 'Project snapshot restored',
      projectInvalid: 'Invalid .mockstage.json project file',
      customPresetSaved: 'Custom camera move saved',
      customPresetDeleted: 'Custom camera move deleted',
      customMoveStarted: 'Custom mode active — drag & zoom at any time, or press Record Move',
      cameraMoveRecorded: 'Custom camera move recorded & smoothed',
      keyframeAutoSaved: 'Camera angle & zoom saved to timeline',
      exportDone: 'Export ready to download',
      exportFailed: 'Export failed',
    },
    landing: {
      nav: {
        cameraCraft: 'Camera craft',
        capabilities: 'Studio tools',
        privacy: 'Local privacy',
        github: 'GitHub',
        githubAria: 'View MockStage repository on GitHub',
        enterStudio: 'Open studio',
      },
      heroTitle: 'Turn flat screens into cinema 3D product films',
      heroSubtitle:
        'Drop UI screenshots or live screen recordings into sculpted hardware, direct your camera, and export watermark-free 4K stills and 60fps video.',
      heroCta: 'Open Studio Workbench',
      heroGithubCta: 'Star on GitHub',
      pausePreview: 'Pause preview',
      playPreview: 'Play preview',
      showcaseAriaLabel: 'Interactive 3D hardware showcase',
      dragHint: 'Drag directly on the hardware to rotate',
      deviceGroupLabel: 'Showcase hardware',
      finishGroupLabel: 'Hardware finish',
      cameraHeading: 'Apply studio camera presets or steer the lens live',
      cameraBody:
        'Start with 8 commercial camera choreographies or press record to capture your own orbit, pan, and macro zoom with automatic smoothing.',
      startWithMove: 'Open studio with this camera move',
      cameraModes: [
        {
          id: 'keynote-reveal',
          presetId: 'keynote-reveal',
          recommendedDevice: 'laptop',
          title: 'Keynote Reveal',
          summary: 'Low side profile sweeps upward into focus as the laptop lid opens cleanly to 108 degrees.',
          metricLabel: '5.0s · 28.8mm',
          pathD: 'M 72 224 Q 165 132 308 112 T 420 124',
          camX: 420,
          camY: 124,
          targetX: 280,
          targetY: 148,
        },
        {
          id: 'hero-orbit',
          presetId: 'hero-orbit',
          recommendedDevice: 'laptop',
          title: 'Hero Orbit',
          summary: 'Continuous spline arc sweeps studio softbox highlights smoothly across chamfered edges.',
          metricLabel: '6.0s · Arc Sweep',
          pathD: 'M 66 154 C 150 244, 410 244, 494 154',
          camX: 494,
          camY: 154,
          targetX: 280,
          targetY: 146,
        },
        {
          id: 'duo-spread',
          presetId: 'duo-spread',
          recommendedDevice: 'duo',
          title: 'Duo Spread',
          summary: 'Opens tight on the laptop display while pulling back smoothly as a phone fans into frame.',
          metricLabel: '5.0s · Dual Hardware',
          pathD: 'M 134 118 C 190 96, 330 162, 434 156',
          camX: 434,
          camY: 156,
          targetX: 280,
          targetY: 148,
        },
        {
          id: 'custom-record',
          startCustom: true,
          recommendedDevice: 'laptop',
          title: 'Live Camera Recording',
          summary: 'Hit record and freely rotate, pan, or zoom right in for custom keyboard close-ups.',
          metricLabel: 'Real-time · Smooth',
          pathD: 'M 86 218 C 148 74, 240 218, 326 98 S 438 190, 474 114',
          camX: 474,
          camY: 114,
          targetX: 280,
          targetY: 148,
        },
      ],
      craftHeading: 'Studio materials, capture, and export inside your browser',
      craftItems: [
        {
          id: 'hardware',
          title: 'Six sculpted hardware rigs',
          body: 'Switch between hinged laptops, titanium phones, studio displays, tablets, frosted glass frames, and dual-device compositions.',
        },
        {
          id: 'media',
          title: 'Images, videos, and live screen capture',
          body: 'Drag files onto the stage, paste screenshots directly, or record any app window live straight onto the 3D display.',
        },
        {
          id: 'export',
          title: 'Watermark-free 4K stills and 60fps video',
          body: 'Render transparent background posters, MP4 and WebM clips with optional shutter blur, and looping GIFs with zero branding.',
        },
        {
          id: 'privacy',
          title: 'Private local processing, zero accounts',
          body: 'Every frame and pixel renders locally on your own graphics hardware. Your unreleased UI never leaves your computer.',
        },
      ],
      closingHeading: 'Direct your first product film in minutes',
      closingCta: 'Launch MockStage Studio',
      footerNote: 'Runs locally in your browser. Your media never leaves your device.',
      footerGithub: 'GitHub',
      footerLicense: 'MIT License',
      backToHome: 'Back to home',
    },
  },
  zh: {
    brandName: 'MockStage',
    devices: {
      laptop: '笔记本',
      phone: '手机',
      display: '显示器',
      tablet: '平板',
      glass: '玻璃窗',
      duo: '双机',
    },
    finishes: {
      titanium: '钛金属原色',
      obsidian: '深空黑',
      silver: '星光银',
      white: '极昼白',
    },
    uploadMedia: '上传贴图',
    recordScreen: '现场录屏',
    stopRecording: '停止录制',
    recordingActive: '正在录制屏幕',
    exportCta: '导出大片',
    saveProject: '保存工程 (.mockstage.json)',
    loadProject: '导入工程 (.mockstage.json)',
    switchLanguage: 'Switch to English',
    switchThemeToLight: '切换到浅色工作台',
    switchThemeToDark: '切换到深色工作台',
    presetsHeading: '电影运镜预设',
    customMovesHeading: '自定义运镜',
    newCustomMove: '新建自定义',
    saveCurrentMove: '保存当前',
    customMovePlaceholder: '输入运镜名称...',
    customActiveLabel: '当前自定义编辑',
    customActiveSummary: '未保存的自定义运镜，点击保存可随时复用。',
    customEmptyHint: '可新建运镜或微调任意预设，点击「保存当前」即可存入此处。',
    deleteCustomMove: '删除自定义运镜',
    recordCameraMove: '开始录制运镜',
    stopCameraMove: '完成录制',
    recordingCameraHint: '录制中：左键任意转角度 · 滚轮放大缩小 · 右键平移',
    customStageHint: '选好时间点后直接拖动旋转或滚轮缩放，自动记下当前机位',
    autoKeyLabel: '自动记机位',
    finishHeading: '机身材质配色',
    deviceControlsHeading: '硬件机械结构',
    lidAngleLabel: '屏幕开合角度',
    dynamicIslandLabel: '灵动岛挖孔',
    windowControlsLabel: '窗口三色栏',
    presets: {
      'keynote-reveal': {
        name: '发布会掀盖',
        summary: '侧低机位摇臂抬升，随掀盖亮屏长焦推近定格。',
      },
      'hero-orbit': {
        name: '优雅环绕',
        summary: '等半径样条弧线环绕，金属倒角高光连续扫过。',
      },
      'isometric-dive': {
        name: '俯冲特写',
        summary: '高空等轴测确立视角，弧线俯冲推入微斜特写。',
      },
      'glide-pan': {
        name: '丝滑横扫',
        summary: '长焦滑轨横移扫屏，搭配轻微电影镜头倾斜。',
      },
      'float-breathe': {
        name: '呼吸循环',
        summary: '周期性 8 字失重悬浮，首尾切线零卡顿无缝循环。',
      },
      'dramatic-tilt-up': {
        name: '仰拍抬升',
        summary: '极低机位 S 型曲线抬升亮相，阻尼弹簧定格。',
      },
      'duo-spread': {
        name: '双机展开',
        summary: '笔记本特写起幅后拉，悬浮手机同步扇形展开。',
      },
      'snap-showcase': {
        name: '卡点快切',
        summary: '变速定焦快切机位，末端阻尼弹簧卡点定格。',
      },
    },
    resetCamera: '复位运镜视角',
    dropHint: '拖入 PNG / JPG / WebP / MP4 / WebM 贴图',
    dropActive: '松开鼠标即可贴入当前 3D 屏幕',
    play: '播放',
    pause: '暂停',
    loop: '循环',
    jumpStart: '回到开头',
    undo: '撤销 (Ctrl+Z)',
    redo: '重做 (Ctrl+Y)',
    durationLabel: '总时长',
    easingLabel: '段末缓动',
    easings: {
      expoOut: '发布会长尾缓出',
      cinemaGlide: '电影丝滑长尾',
      speedRamp: '剪辑变速卡点',
      easeOutCubic: '柔和减速',
      easeInOutQuint: '电影对称缓动',
      spring: '阻尼弹簧',
      linear: '线性匀速',
    },
    addKeyframe: '打关键帧',
    updateKeyframe: '更新机位',
    deleteKeyframe: '删除',
    inspectorTabs: {
      screen: '贴图',
      pose: '姿态',
      studio: '灯光',
      backdrop: '舞台',
    },
    primaryScreenLabel: '主屏幕贴图',
    secondaryScreenLabel: '手机副屏贴图',
    sampleActive: '当前使用内置动态示例界面',
    replaceFile: '选择文件',
    resetSample: '恢复示例',
    pasteShortcutHint: '提示：在页面任意位置按 Ctrl+V 可直接粘贴剪贴板截图。',
    trimHeading: '视频片段裁剪',
    trimStartLabel: '入点',
    trimEndLabel: '出点',
    fitModeLabel: '画面适配',
    fitModes: {
      fill: '铺满裁切',
      contain: '完整留边',
      'smart-fill': '智能取色填充',
    },
    screenBrightnessLabel: '屏幕亮度',
    poseHeading: '当前关键帧机位与姿态',
    posePitchLabel: '俯仰角 (Pitch)',
    poseYawLabel: '偏航角 (Yaw)',
    poseRollLabel: '横滚角 (Roll)',
    posePosXLabel: '横向偏移 X',
    posePosYLabel: '纵向偏移 Y',
    posePosZLabel: '景深偏移 Z',
    poseFovLabel: '镜头焦距 FOV',
    poseCameraRollLabel: '镜头倾斜 Roll',
    poseSpreadLabel: '双机分离度',
    poseReset: '归零机身旋转',
    aaQualityLabel: '画面抗锯齿',
    aaModes: {
      ultra: '超采样 2× SSAA',
      standard: '标准 MSAA',
    },
    keyAzimuthLabel: '主光方位角',
    keyElevationLabel: '主光俯仰角',
    keyIntensityLabel: '主光强度',
    rimToneLabel: '轮廓光色调',
    rimTones: {
      cool: '冷调棚灯',
      warm: '暖钨丝光',
      neutral: '中性日光',
      violet: '霓虹紫光',
    },
    rimIntensityLabel: '轮廓光强度',
    softboxReflectionLabel: '柔光箱反射',
    shadowOpacityLabel: '接触阴影浓度',
    shadowSoftnessLabel: '阴影弥散度',
    aspectRatioLabel: '画幅比例',
    stageBackgroundLabel: '舞台背景',
    backgrounds: {
      'obsidian-glow': '曜石微光',
      'studio-slate': '影棚灰阶',
      'midnight-indigo': '午夜深蓝',
      'arctic-silver': '极地银白',
      'warm-ivory': '暖调象牙',
      'cobalt-dusk': '钴蓝暮色',
      transparent: '透明底 (Alpha)',
    },
    backdropTextHeading: '3D 空间背景大字',
    backdropTextEnable: '在样机后方显示',
    backdropHeadlineLabel: '主标题',
    backdropSublineLabel: '副标题',
    backdropColorLabel: '文字颜色',
    backdropOpacityLabel: '透明度',
    backdropScaleLabel: '缩放比例',
    backdropYOffsetLabel: '垂直偏移',
    exportDialogTitle: '离线导出中心',
    exportClose: '关闭导出窗口',
    exportCards: {
      video: {
        label: '60fps 视频',
        noteMp4: '基于浏览器 WebCodecs 满速直出 H.264 MP4，兼容各大社交与剪辑平台。',
        noteWebm: '本地高码率 WebM 视频编码，支持 Alpha 透明通道导出。',
      },
      png: {
        label: '4K 海报',
        note: '超采样单帧 PNG 大图，透明底直出拖入 Figma / PPT。',
      },
      gif: {
        label: 'README 动图',
        note: 'Web Worker 后台量化 GIF89a 编码，严丝合缝无限循环。',
      },
    },
    videoContainerLabel: '封装格式',
    mp4Label: 'MP4 (H.264)',
    webmLabel: 'WebM (VP9)',
    motionBlurLabel: '电影快门运动模糊 (4× 子帧混合)',
    alphaWebmNote: '透明背景视频会自动切换为 WebM (VP9) 封装。',
    resolutionLabel: '导出分辨率',
    frameRateLabel: '帧率',
    bitrateLabel: '视频码率',
    gifWidthLabel: 'GIF 宽度',
    transparentBgLabel: '导出透明背景 (Alpha)',
    posterTimeLabel: '取帧时间点',
    startExport: '开始渲染导出',
    cancelExport: '取消',
    downloadFile: '保存文件',
    exportPhases: {
      preparing: '正在准备离屏管线',
      rendering: '正在渲染帧画面',
      encoding: '正在编码输出',
      done: '渲染完成',
    },
    mobileTabs: {
      presets: '运镜',
      stage: '视口',
      timeline: '时间轴',
      inspector: '属性',
    },
    toasts: {
      mediaLoaded: '屏幕贴图已更新',
      mediaError: '无法读取该媒体文件',
      captureAttached: '现场录屏已自动贴入 3D 屏幕',
      captureUnsupported: '当前浏览器不支持屏幕录制 API',
      captureFailed: '录屏已取消或未能启动',
      keyframeAdded: '已在当前时间点添加关键帧',
      keyframeUpdated: '已更新关键帧机位',
      keyframeMinGuard: '时间轴至少需要保留两个关键帧',
      projectSaved: '工程配置文件已导出',
      projectLoaded: '工程配置已恢复',
      projectInvalid: '无效的 .mockstage.json 工程文件',
      customPresetSaved: '自定义运镜已保存',
      customPresetDeleted: '自定义运镜已删除',
      customMoveStarted: '已进入自定义运镜：可随时旋转缩放自动打帧，或点「开始录制运镜」',
      cameraMoveRecorded: '自定义运镜已录制并自动平滑，开始预览',
      keyframeAutoSaved: '已自动记录当前时间点的角度与缩放',
      exportDone: '渲染完成，可立即下载',
      exportFailed: '导出失败',
    },
    landing: {
      nav: {
        cameraCraft: '运镜编排',
        capabilities: '工坊能力',
        privacy: '本地隐私',
        github: 'GitHub',
        githubAria: '查看 MockStage GitHub 开源仓库',
        enterStudio: '进入工作台',
      },
      heroTitle: '把屏幕截图，拍成电影级 3D 发布会大片',
      heroSubtitle:
        '拖入产品界面或现场录屏，自由操控镜头角度与远近质感，零水印直出 4K 大图与满帧高清视频。',
      heroCta: '立即进入影棚工作台',
      heroGithubCta: 'GitHub 开源仓库',
      pausePreview: '暂停预览',
      playPreview: '继续预览',
      showcaseAriaLabel: '可交互 3D 硬件样机实时预览',
      dragHint: '可直接在画面上拖动旋转机身角度',
      deviceGroupLabel: '展示设备选择',
      finishGroupLabel: '机身配色选择',
      cameraHeading: '既能一键套用电影运镜，也能拿鼠标自由录制镜头',
      cameraBody:
        '内置 8 套按商业宣传片节奏调校好的平滑运镜，也支持直接拖动旋转、滚轮推进键盘微距，实时录出你自己的运镜轨迹。',
      startWithMove: '用这套运镜进入工作台',
      cameraModes: [
        {
          id: 'keynote-reveal',
          presetId: 'keynote-reveal',
          recommendedDevice: 'laptop',
          title: '发布会掀盖',
          summary: '低机位摇臂配合屏幕缓缓掀盖亮屏，长焦顺滑推进并稳稳落定居中特写。',
          metricLabel: '5.0 秒 · 推近亮屏',
          pathD: 'M 72 224 Q 165 132 308 112 T 420 124',
          camX: 420,
          camY: 124,
          targetX: 280,
          targetY: 148,
        },
        {
          id: 'hero-orbit',
          presetId: 'hero-orbit',
          recommendedDevice: 'laptop',
          title: '优雅环绕',
          summary: '大弧度样条连续环绕，让棚灯高光匀速滑过金属机身倒角与玻璃屏幕边缘。',
          metricLabel: '6.0 秒 · 连续弧线',
          pathD: 'M 66 154 C 150 244, 410 244, 494 154',
          camX: 494,
          camY: 154,
          targetX: 280,
          targetY: 146,
        },
        {
          id: 'duo-spread',
          presetId: 'duo-spread',
          recommendedDevice: 'duo',
          title: '双机展开',
          summary: '起幅先聚焦笔记本桌面界面，镜头轻退的同时手机副屏优雅扇形滑入。',
          metricLabel: '5.0 秒 · 桌面移动协同',
          pathD: 'M 134 118 C 190 96, 330 162, 434 156',
          camX: 434,
          camY: 156,
          targetX: 280,
          targetY: 148,
        },
        {
          id: 'custom-record',
          startCustom: true,
          recommendedDevice: 'laptop',
          title: '自由录制运镜',
          summary: '点开录制后直接拿鼠标转角度、拉近特写或推远拉景，松手自动帮你消抖平滑。',
          metricLabel: '实时手操 · 自动平滑',
          pathD: 'M 86 218 C 148 74, 240 218, 326 98 S 438 190, 474 114',
          camX: 474,
          camY: 114,
          targetX: 280,
          targetY: 148,
        },
      ],
      craftHeading: '从设备建模到成片导出，全都在你的浏览器里完成',
      craftItems: [
        {
          id: 'hardware',
          title: '六款精细建模 3D 硬件随心切换',
          body: '涵盖可开合笔记本、钛金属旗舰手机、曲面边框显示器、平板、悬浮毛玻璃窗以及双机同台组合。',
        },
        {
          id: 'media',
          title: '拖图、贴视频、甚至直接录屏',
          body: '网页任意位置粘贴截图、拖入界面视频，或者点击现场录屏把正在操作的应用直接贴进 3D 屏幕。',
        },
        {
          id: 'export',
          title: '零水印导出 4K 透明海报与满帧视频',
          body: '支持无背景 4K 高清图、60 帧高清视频以及开源项目专用的无限循环动图，全过程不加任何水印。',
        },
        {
          id: 'privacy',
          title: '纯本地运行，绝不上传未发布的截图',
          body: '不用注册登录，所有画面完全靠你自己的设备显卡算出，哪怕是未公开的保密界面也可以放心贴图。',
        },
      ],
      closingHeading: '现在就打开影棚，拍出你的产品高光时刻',
      closingCta: '立即进入 MockStage 影棚',
      footerNote: '纯本地浏览器运行，素材永不上传服务器，零水印免费使用。',
      footerGithub: 'GitHub 开源仓库',
      footerLicense: 'MIT 开源协议',
      backToHome: '返回首页',
    },
  },
};

export const ASPECT_OPTIONS: AspectRatioId[] = ['16:9', '9:16', '1:1', '4:5'];
