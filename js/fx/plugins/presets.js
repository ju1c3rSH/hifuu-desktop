/* plugins/presets.js - 场景气氛组合预设（可直接被 FX_PRESET 与工坊 UI 调用） */

export function registerBuiltinPresets(registry) {
  registry.registerPreset('train_night', {
    label: '夜行列车',
    description: '窗外流光 + 轻暗角 + 35mm 颗粒',
    effects: [
      { id: 'train-lights', layer: 'back', params: { level: 0.9, count: 16 } },
      { id: 'vignette', layer: 'screen', params: { level: 0.48, color: '#080b12' } },
      { id: 'film-grain', layer: 'screen', params: { level: 0.32 } }
    ]
  });

  registry.registerPreset('takao_cave', {
    label: '地下石室',
    description: '石室浮尘 + 幽深冷暗角',
    effects: [
      { id: 'dust', layer: 'front', params: { level: 0.75, count: 30, color: '#d8d2c6' } },
      { id: 'vignette', layer: 'screen', params: { level: 0.72, softness: 0.48, color: '#050608' } }
    ]
  });

  registry.registerPreset('world_b_cold', {
    label: '镜之京都',
    description: '细碎冬雪 + 钢蓝冷调暗角',
    effects: [
      { id: 'snow', layer: 'front', params: { level: 0.65, count: 44, speed: 0.85 } },
      { id: 'vignette', layer: 'screen', params: { level: 0.5, color: '#0a121e' } },
      { id: 'film-grain', layer: 'screen', params: { level: 0.22 } }
    ]
  });

  registry.registerPreset('clubroom_sunset', {
    label: '部室夕照',
    description: '暖金浮尘 + 柔和暖暗角',
    effects: [
      { id: 'dust', layer: 'front', params: { level: 0.85, count: 36, color: '#ffe6b8' } },
      { id: 'vignette', layer: 'screen', params: { level: 0.34, color: '#1b140e' } },
      { id: 'film-grain', layer: 'screen', params: { level: 0.22 } }
    ]
  });

  registry.registerPreset('rooftop_geminids', {
    label: '天台流星',
    description: '双子座星空 + 偶发流星 + 冷夜暗角',
    effects: [
      { id: 'stars', layer: 'back', params: { level: 0.95, count: 80, meteorRate: 1.4 } },
      { id: 'vignette', layer: 'screen', params: { level: 0.44, color: '#080e1a' } }
    ]
  });

  registry.registerPreset('konbini_erasure', {
    label: '除籍异变',
    description: '除籍扫带 + 冷调胶片颗粒',
    effects: [
      { id: 'erasure', layer: 'screen', params: { level: 0.85, speed: 1.15 } },
      { id: 'film-grain', layer: 'screen', params: { level: 0.42 } }
    ]
  });

  registry.registerPreset('seam_0317', {
    label: '03:17 满涨',
    description: '竖直光缝 + 星空 + 上升微光浮粒',
    effects: [
      { id: 'stars', layer: 'back', params: { level: 0.6, count: 52, meteorRate: 0.6 } },
      { id: 'embers', layer: 'front', params: { level: 0.85, count: 30 } },
      { id: 'seam', layer: 'screen', params: { level: 1.0, period: 3.17 } },
      { id: 'halation', layer: 'screen', params: { level: 0.85 } },
      { id: 'film-grain', layer: 'screen', params: { level: 0.24 } }
    ]
  });

  registry.registerPreset('morning_light', {
    label: '晨光归途',
    description: '温暖金色浮尘 + 淡化暗角',
    effects: [
      { id: 'dust', layer: 'front', params: { level: 0.9, count: 38, color: '#fff0cc' } },
      { id: 'vignette', layer: 'screen', params: { level: 0.22, color: '#241e16' } }
    ]
  });

  registry.registerPreset('vortex_fall', {
    label: '时空坠落',
    description: '涡流呼呼风痕 + 疾驰星屑 + 隧道深暗角',
    effects: [
      { id: 'stars', layer: 'back', params: { level: 0.9, count: 90, speed: 2.2, meteorRate: 2.4 } },
      { id: 'vortex-wind', layer: 'front', params: { level: 1.0, count: 52, speed: 1.35, swirl: 0.85 } },
      { id: 'vignette', layer: 'screen', params: { level: 0.72, softness: 0.36, color: '#090714' } }
    ]
  });
}
