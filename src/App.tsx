import { useMemo, useState } from 'react'
import { Gamepad2, Gauge, MonitorSmartphone, ScanLine, Shield, WandSparkles } from 'lucide-react'
import { Navbar } from './components/Navbar'
import { HeroSection } from './components/HeroSection'
import { Footer } from './components/Footer'
import { DeviceForm } from './components/DeviceForm'
import { SensitivityPreferenceSelector } from './components/SensitivityPreferenceSelector'
import { SensitivityResult } from './components/SensitivityResult'
import { ConfigurationHistory } from './components/ConfigurationHistory'
import { ToastNotification } from './components/ToastNotification'
import { LoadingAnimation } from './components/LoadingAnimation'
import { ConfirmationDialog } from './components/ConfirmationDialog'
import { useConfigurationHistory } from './hooks/useConfigurationHistory'
import { generateSensitivity, recommendedFireButton } from './utils/generator'
import type { Configuration, DeviceCategory, OperatingSystem, SensitivityKey, SensitivityPreference, SensitivityValues } from './types'

function App() {
  const [os, setOs] = useState<OperatingSystem>('iOS')
  const [category, setCategory] = useState<DeviceCategory>('iPhone')
  const [model, setModel] = useState('')
  const [preference, setPreference] = useState<SensitivityPreference>('MEDIUM')
  const [sensitivities, setSensitivities] = useState<SensitivityValues | null>(null)
  const [fireButton, setFireButton] = useState(50)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')
  const [toastError, setToastError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<string | 'clear' | null>(null)
  const { configurations, save, remove, clear } = useConfigurationHistory()

  const notify = (message: string, error = false) => {
    setToast(message)
    setToastError(error)
    window.setTimeout(() => setToast(''), 2600)
  }

  const currentInput = useMemo(() => ({ os, category, model: model.trim(), preference }), [os, category, model, preference])

  const applyGenerated = (input = currentInput) => {
    setSensitivities(generateSensitivity(input))
    setFireButton(recommendedFireButton(input.preference))
  }

  const generate = () => {
    if (!model.trim()) {
      notify('Vui lòng nhập tên thiết bị.', true)
      return
    }
    setLoading(true)
    window.setTimeout(() => {
      applyGenerated()
      setLoading(false)
      document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      notify('Đã tạo cấu hình khởi đầu.')
    }, 500)
  }

  const updateSensitivity = (key: SensitivityKey, value: number) =>
    setSensitivities((current) => current ? { ...current, [key]: value } : current)

  const copySettings = async () => {
    if (!sensitivities) return
    const text = `ĐỎ NHẠY FF\n\nDevice: ${model}\n\nOS: ${os}\n\nStyle: ${preference}\n\nGeneral: ${sensitivities.general}\nRed Dot: ${sensitivities.redDot}\n2x Scope: ${sensitivities.scope2x}\n4x Scope: ${sensitivities.scope4x}\nSniper Scope: ${sensitivities.sniper}\nFree Look: ${sensitivities.freeLook}\nFire Button: ${fireButton}%`
    try {
      await navigator.clipboard.writeText(text)
      notify('Đã sao chép toàn bộ cấu hình.')
    } catch {
      notify('Không thể truy cập clipboard.', true)
    }
  }

  const saveCurrent = () => {
    if (!sensitivities) return
    setSaving(true)
    const configuration: Configuration = {
      ...currentInput, id: crypto.randomUUID(), sensitivities: { ...sensitivities },
      fireButton, createdAt: new Date().toISOString(),
    }
    save(configuration)
    window.setTimeout(() => setSaving(false), 250)
    notify('Đã lưu cấu hình.')
  }

  const loadConfiguration = (configuration: Configuration) => {
    setOs(configuration.os)
    setCategory(configuration.category)
    setModel(configuration.model)
    setPreference(configuration.preference)
    setSensitivities(configuration.sensitivities)
    setFireButton(configuration.fireButton)
    document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' })
    notify('Đã tải cấu hình đã lưu.')
  }

  const confirmDelete = () => {
    if (pendingDelete === 'clear') clear()
    else if (pendingDelete) remove(pendingDelete)
    setPendingDelete(null)
    notify(pendingDelete === 'clear' ? 'Đã xóa toàn bộ lịch sử.' : 'Đã xóa cấu hình.')
  }

  const reset = () => {
    applyGenerated()
    notify('Đã đặt lại cấu hình gốc.')
  }

  return (
    <>
      <Navbar />
      <main>
        <HeroSection />

        <section className="features" id="features">
          {[
            { Icon: WandSparkles, title: 'Tạo thông minh', text: 'Gợi ý có kiểm soát theo thiết bị, hệ điều hành và phong cách.' },
            { Icon: Gauge, title: 'Tinh chỉnh tức thì', text: 'Điều chỉnh từng thông số và nút bắn trực tiếp trên dashboard.' },
            { Icon: Shield, title: 'Lưu trên thiết bị', text: 'Cấu hình của bạn được lưu riêng bằng LocalStorage.' },
          ].map(({ Icon, title, text }) => (
            <article className="feature-card" key={title}>
              <span><Icon size={22} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </section>

        <section className="generator-section" id="generator">
          <div className="section-heading">
            <div><span className="section-kicker">Configuration studio</span><h2>Thiết lập thiết bị</h2></div>
            <Gamepad2 />
          </div>
          <DeviceForm os={os} category={category} model={model} onOsChange={setOs} onCategoryChange={setCategory} onModelChange={setModel} />
          <SensitivityPreferenceSelector value={preference} onChange={setPreference} />
          <button type="button" className="generate-button" onClick={generate} disabled={loading}>
            {loading ? <LoadingAnimation /> : <><WandSparkles size={19} /> TẠO CẤU HÌNH</>}
          </button>
          <p className="disclaimer">Cấu hình là gợi ý khởi đầu, không phải thông số được xác minh khoa học cho từng thiết bị. Hãy thử và tinh chỉnh theo cảm giác thực tế.</p>
        </section>

        {sensitivities && (
          <div id="result">
            <SensitivityResult
              input={currentInput}
              sensitivities={sensitivities}
              fireButton={fireButton}
              onSensitivityChange={updateSensitivity}
              onFireButtonChange={setFireButton}
              onCopy={copySettings}
              onRegenerate={() => { applyGenerated(); notify('Đã tạo lại cấu hình.') }}
              onReset={reset}
              onSave={saveCurrent}
              saving={saving}
            />
          </div>
        )}

        <section className="guide" id="guide">
          <div className="section-heading"><div><span className="section-kicker">Quy trình</span><h2>Ba bước đến cấu hình khởi đầu</h2></div></div>
          <div className="steps">
            {[
              { Icon: MonitorSmartphone, title: 'Chọn thiết bị', text: 'Chọn hệ điều hành, loại máy và nhập model tùy ý.' },
              { Icon: ScanLine, title: 'Chọn phong cách', text: 'LOW ổn định, MEDIUM cân bằng hoặc HIGH phản xạ nhanh.' },
              { Icon: Gauge, title: 'Tinh chỉnh', text: 'Điều chỉnh từng thanh và nút bắn, sau đó lưu lại.' },
            ].map(({ Icon, title, text }, index) => (
              <article key={title}><b>0{index + 1}</b><Icon size={26} /><h3>{title}</h3><p>{text}</p>
              </article>
            ))}
          </div>
          <div className="compatibility"><strong>Tương thích</strong><span>iPhone</span><span>iPad</span><span>Android Phone</span><span>Android Tablet</span></div>
        </section>

        <ConfigurationHistory configurations={configurations} onLoad={loadConfiguration} onDelete={setPendingDelete} onClear={() => setPendingDelete('clear')} />
      </main>
      <Footer />
      <ToastNotification message={toast} error={toastError} />
      <ConfirmationDialog open={pendingDelete !== null} title={pendingDelete === 'clear' ? 'Xóa toàn bộ lịch sử?' : 'Xóa cấu hình này?'} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </>
  )
}

export default App
