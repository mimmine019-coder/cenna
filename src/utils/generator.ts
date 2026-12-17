import type { DeviceCategory, GeneratorInput, OperatingSystem, SensitivityPreference, SensitivityValues } from '../types'

const presets: Record<SensitivityPreference, SensitivityValues> = {
  LOW: { general: 145, redDot: 140, scope2x: 135, scope4x: 125, sniper: 78, freeLook: 120 },
  MEDIUM: { general: 165, redDot: 160, scope2x: 155, scope4x: 145, sniper: 88, freeLook: 140 },
  HIGH: { general: 185, redDot: 180, scope2x: 175, scope4x: 165, sniper: 98, freeLook: 160 },
}

const categories: Record<DeviceCategory, number> = {
  iPhone: 2, iPad: 5, 'Android Phone': 0, 'Android Tablet': 7,
}

const operatingSystems: Record<OperatingSystem, number> = { iOS: 1, Android: 0 }

function hashModel(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

function clamp(value: number) {
  return Math.max(0, Math.min(200, Math.round(value)))
}

export function generateSensitivity(input: GeneratorInput): SensitivityValues {
  const modelHash = hashModel(input.model.trim().toLowerCase())
  const modelShift = (modelHash % 7) - 3
  const categoryShift = categories[input.category]
  const osShift = operatingSystems[input.os]
  const combinedShift = modelShift + categoryShift + osShift
  const base = presets[input.preference]

  return {
    general: clamp(base.general + combinedShift),
    redDot: clamp(base.redDot + combinedShift + (modelHash % 3)),
    scope2x: clamp(base.scope2x + combinedShift - (modelHash % 2)),
    scope4x: clamp(base.scope4x + combinedShift - 2),
    sniper: clamp(base.sniper + combinedShift * 0.35),
    freeLook: clamp(base.freeLook + combinedShift + 2),
  }
}

export function recommendedFireButton(preference: SensitivityPreference) {
  return preference === 'LOW' ? 42 : preference === 'MEDIUM' ? 50 : 58
}
