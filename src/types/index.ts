export type OperatingSystem = 'iOS' | 'Android'
export type DeviceCategory = 'iPhone' | 'iPad' | 'Android Phone' | 'Android Tablet'
export type SensitivityPreference = 'LOW' | 'MEDIUM' | 'HIGH'

export type SensitivityKey = 'general' | 'redDot' | 'scope2x' | 'scope4x' | 'sniper' | 'freeLook'

export interface SensitivityValues {
  general: number
  redDot: number
  scope2x: number
  scope4x: number
  sniper: number
  freeLook: number
}

export interface GeneratorInput {
  os: OperatingSystem
  category: DeviceCategory
  model: string
  preference: SensitivityPreference
}

export interface Configuration extends GeneratorInput {
  id: string
  sensitivities: SensitivityValues
  fireButton: number
  createdAt: string
}
