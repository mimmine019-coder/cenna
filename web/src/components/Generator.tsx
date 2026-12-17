import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import type { Category, GeneratedConfig, Platform, PresetKey, PresetSummary, SavedConfig } from '../types';
import ResultCard from './ResultCard';

const FALLBACK_PRESETS: PresetSummary[] = [
  { key: 'low', label: 'Độ nhạy thấp', description: 'Ưu tiên kiểm soát ổn định, tâm ngắm ít trượt.' },
  { key: 'medium', label: 'Độ nhạy trung bình', description: 'Cân bằng giữa kiểm soát và kéo tâm.' },
  { key: 'high', label: 'Độ nhạy cao', description: 'Ưu tiên kéo tâm nhanh, flick và one-tap.' },
];

interface Suggestion {
  model: string;
  brand: string;
  platform: Platform;
  category: Category;
  screenInches: number;
  refreshRate: number;
}

const STEPS = ['Hệ điều hành', 'Loại thiết bị', 'Model', 'Mức độ nhạy'];

export default function Generator() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [model, setModel] = useState('');
  const [preset, setPreset] = useState<PresetKey>('medium');
  const [screen, setScreen] = useState('');
  const [refresh, setRefresh] = useState('');
  const [presets, setPresets] = useState<PresetSummary[]>(FALLBACK_PRESETS);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [config, setConfig] = useState<GeneratedConfig | null>(null);
  const [variant, setVariant] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ presets: PresetSummary[] }>('/sensitivity/presets')
      .then((response) => {
        if (response.presets.length === 3) setPresets(response.presets);
      })
      .catch(() => {
        /* keep fallback copy */
      });
  }, []);

  useEffect(() => {
    if (!platform || !category || model.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      api
        .get<{ suggestions: Suggestion[] }>(
          `/devices/suggest?q=${encodeURIComponent(model.trim())}&platform=${platform}&category=${category}`,
        )
        .then((response) => setSuggestions(response.suggestions))
        .catch(() => setSuggestions([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [model, platform, category]);

  const currentStep = !platform ? 1 : !category ? 2 : model.trim().length < 2 ? 3 : 4;

  const choosePlatform = (value: Platform): void => {
    if (value !== platform) setCategory(null);
    setPlatform(value);
    setSuggestions([]);
  };

  const generate = async (nextVariant: number): Promise<void> => {
    setError(null);
    setSavedNotice(null);

    if (!platform || !category) {
      setError('Vui lòng chọn hệ điều hành và loại thiết bị.');
      return;
    }
    if (model.trim().length < 2) {
      setError('Vui lòng nhập tên model thiết bị (ít nhất 2 ký tự).');
      return;
    }

    const specs: { screenInches?: number; refreshRate?: number } = {};
    if (screen.trim()) {
      const value = Number(screen);
      if (!Number.isFinite(value) || value < 3 || value > 20) {
        setError('Kích thước màn hình phải trong khoảng 3" đến 20".');
        return;
      }
      specs.screenInches = value;
    }
    if (refresh.trim()) {
      const value = Number(refresh);
      if (!Number.isFinite(value) || value < 30 || value > 240) {
        setError('Tần số quét phải trong khoảng 30Hz đến 240Hz.');
        return;
      }
      specs.refreshRate = value;
    }

    setLoading(true);
    try {
      const response = await api.post<{ config: GeneratedConfig }>('/sensitivity/generate', {
        platform,
        category,
        model: model.trim(),
        preset,
        variant: nextVariant,
        ...(Object.keys(specs).length ? { specs } : {}),
      });
      setConfig(response.config);
      setVariant(nextVariant);
      window.setTimeout(() => {
        document.getElementById('ket-qua')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="tao-do-nhay" className="section">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">SENSITIVITY GENERATOR</span>
          <h2 className="section-title">Tạo độ nhạy cho đúng thiết bị của bạn</h2>
          <p className="section-sub">
            Bốn bước, không cần tìm cấu hình có sẵn. Model chưa có trong database vẫn tạo được bằng thuật toán dự
            phòng.
          </p>
        </div>

        <div className="card generator">
          <div className="generator-head">
            <h2>Tạo cấu hình</h2>
            <div className="stepper">
              {STEPS.map((label, index) => {
                const step = index + 1;
                const state = step === currentStep ? 'is-active' : step < currentStep ? 'is-done' : '';
                return (
                  <span key={label} className={`stepper-item ${state}`.trim()}>
                    <span className="stepper-num">{step}</span>
                    {label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="generator-body">
            <div className="step-block">
              <div className="step-block-head">
                <h3>1. Chọn hệ điều hành</h3>
                <span>Bắt buộc</span>
              </div>
              <div className="option-grid">
                <button
                  type="button"
                  className={`option-card${platform === 'ios' ? ' is-selected' : ''}`}
                  onClick={() => choosePlatform('ios')}
                  aria-pressed={platform === 'ios'}
                >
                  <span className="option-title">
                    <span className="dot" aria-hidden="true" />
                    iOS
                  </span>
                  <span className="option-desc">iPhone và iPad</span>
                </button>
                <button
                  type="button"
                  className={`option-card${platform === 'android' ? ' is-selected' : ''}`}
                  onClick={() => choosePlatform('android')}
                  aria-pressed={platform === 'android'}
                >
                  <span className="option-title">
                    <span className="dot" aria-hidden="true" />
                    Android
                  </span>
                  <span className="option-desc">Điện thoại và máy tính bảng Android</span>
                </button>
              </div>
            </div>

            <div className="step-block">
              <div className="step-block-head">
                <h3>2. Chọn loại thiết bị</h3>
                <span>{platform ? 'Bắt buộc' : 'Chọn hệ điều hành trước'}</span>
              </div>
              <div className="option-grid">
                <button
                  type="button"
                  className={`option-card${category === 'phone' ? ' is-selected' : ''}`}
                  onClick={() => setCategory('phone')}
                  disabled={!platform}
                  aria-pressed={category === 'phone'}
                >
                  <span className="option-title">
                    <span className="dot" aria-hidden="true" />
                    {platform === 'ios' ? 'iPhone' : 'Điện thoại Android'}
                  </span>
                  <span className="option-desc">Màn hình 5–7 inch, cầm tay</span>
                </button>
                <button
                  type="button"
                  className={`option-card${category === 'tablet' ? ' is-selected' : ''}`}
                  onClick={() => setCategory('tablet')}
                  disabled={!platform}
                  aria-pressed={category === 'tablet'}
                >
                  <span className="option-title">
                    <span className="dot" aria-hidden="true" />
                    {platform === 'ios' ? 'iPad' : 'Máy tính bảng Android'}
                  </span>
                  <span className="option-desc">Màn hình 8–15 inch, vùng chạm lớn</span>
                </button>
              </div>
            </div>

            <div className="step-block">
              <div className="step-block-head">
                <h3>3. Nhập thiết bị</h3>
                <span>Tên model</span>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="model-input">
                  Tên model điện thoại / máy tính bảng
                </label>
                <input
                  id="model-input"
                  className="input"
                  type="text"
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  placeholder="Ví dụ: iPhone 16 Pro, Galaxy S26 Ultra, Redmi Note 14…"
                  autoComplete="off"
                  maxLength={80}
                />
                {suggestions.length > 0 && (
                  <div className="suggestions" role="listbox" aria-label="Gợi ý model">
                    {suggestions.map((suggestion) => (
                      <button
                        key={`${suggestion.model}-${suggestion.brand}`}
                        type="button"
                        className="suggestion-item"
                        onClick={() => {
                          setModel(suggestion.model);
                          setSuggestions([]);
                        }}
                      >
                        {suggestion.model}
                      </button>
                    ))}
                  </div>
                )}
                <p className="hint">
                  Không thấy model của bạn? Cứ nhập tên máy — hệ thống nhận diện hãng và dùng thuật toán dự phòng.
                </p>
              </div>

              <div className="spec-row">
                <div className="field">
                  <label className="field-label" htmlFor="screen-input">
                    Kích thước màn hình (inch)
                  </label>
                  <input
                    id="screen-input"
                    className="input"
                    type="number"
                    inputMode="decimal"
                    min={3}
                    max={20}
                    step={0.1}
                    value={screen}
                    onChange={(event) => setScreen(event.target.value)}
                    placeholder="Không bắt buộc"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="refresh-input">
                    Tần số quét (Hz)
                  </label>
                  <input
                    id="refresh-input"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={30}
                    max={240}
                    step={1}
                    value={refresh}
                    onChange={(event) => setRefresh(event.target.value)}
                    placeholder="Không bắt buộc"
                  />
                </div>
              </div>
            </div>

            <div className="step-block">
              <div className="step-block-head">
                <h3>4. Chọn mức độ nhạy</h3>
                <span>Ba chế độ</span>
              </div>
              <div className="preset-grid">
                {presets.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`preset-card${preset === item.key ? ' is-selected' : ''}`}
                    onClick={() => setPreset(item.key)}
                    aria-pressed={preset === item.key}
                  >
                    <span className="preset-name">{item.label}</span>
                    <span className="preset-desc">{item.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="form-error">{error}</div>}
            {savedNotice && <div className="form-success">{savedNotice}</div>}

            <div className="form-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => void generate(0)} disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Đang tính toán…
                  </>
                ) : (
                  'Xác nhận tạo độ nhạy'
                )}
              </button>
              <span className="hint">Không cần đăng nhập. Đăng nhập để lưu và xem lại lịch sử.</span>
            </div>
          </div>
        </div>

        <div id="ket-qua">
          {config && (
            <ResultCard
              config={config}
              regenerating={loading}
              onRegenerate={() => void generate(variant + 1)}
              onSaved={(saved: SavedConfig) => setSavedNotice(`Đã lưu "${saved.deviceLabel}" vào tài khoản.`)}
            />
          )}
        </div>
      </div>
    </section>
  );
}
