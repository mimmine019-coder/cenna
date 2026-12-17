import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';
import { CATEGORY_LABEL, PLATFORM_LABEL, configToText, deviceLabel, formatDate } from '../lib/format';
import type { GeneratedConfig, GeneratedParam, SavedConfig } from '../types';
import HudPreview from './HudPreview';

interface ResultCardProps {
  config: GeneratedConfig;
  onRegenerate: () => void;
  regenerating: boolean;
  onSaved?: (config: SavedConfig) => void;
}

export default function ResultCard({ config, onRegenerate, regenerating, onSaved }: ResultCardProps) {
  const { user } = useAuth();
  const [params, setParams] = useState<GeneratedParam[]>(config.params);
  const [editing, setEditing] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setParams(config.params);
    setEditing(false);
    setSaveState('idle');
    setMessage(null);
  }, [config]);

  const hudLayout = useMemo(
    () => config.hud.layouts.find((layout) => layout.fingerCount === config.fireButton.fingerCount) ?? config.hud.layouts[0],
    [config],
  );

  const adjusted = params.some((param, index) => param.value !== config.params[index]?.value);

  const updateParam = (key: string, delta: number): void => {
    setParams((current) =>
      current.map((param) =>
        param.key === key
          ? { ...param, value: Math.min(param.max, Math.max(param.min, param.value + delta)) }
          : param,
      ),
    );
  };

  const setParamValue = (key: string, raw: number): void => {
    setParams((current) =>
      current.map((param) =>
        param.key === key ? { ...param, value: Math.min(param.max, Math.max(param.min, Math.round(raw))) } : param,
      ),
    );
  };

  const handleCopy = async (): Promise<void> => {
    const text = configToText({ ...config, params });
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
        setCopyState('copied');
      } catch {
        setCopyState('error');
      }
    }
    window.setTimeout(() => setCopyState('idle'), 2600);
  };

  const handleSave = async (): Promise<void> => {
    setSaveState('saving');
    setMessage(null);
    try {
      const response = await api.post<{ config: SavedConfig }>('/configs', {
        deviceLabel: deviceLabel(config.device.brand, config.device.model),
        platform: config.device.platform,
        category: config.device.category,
        modelInput: config.device.model,
        presetKey: config.preset.key,
        params,
        fireButton: config.fireButton,
        hud: config.hud,
        deviceProfile: config.device,
      });
      setSaveState('saved');
      onSaved?.(response.config);
    } catch (error) {
      setSaveState('error');
      setMessage(errorMessage(error));
    }
  };

  return (
    <section className="card result" aria-live="polite">
      <div className="result-head">
        <div className="result-device">
          <h3>{deviceLabel(config.device.brand, config.device.model)}</h3>
          <div className="result-meta">
            <span className="chip is-accent">{config.preset.label}</span>
            <span className="chip">{PLATFORM_LABEL[config.device.platform]}</span>
            <span className="chip">{CATEGORY_LABEL[config.device.category]}</span>
            <span className="chip">
              {config.device.screenInches}" · {config.device.refreshRate}Hz
            </span>
            <span className="chip">{formatDate(config.meta.generatedAt)}</span>
          </div>
        </div>
        <div className="result-meta">
          <span className="chip">
            {config.device.source === 'catalog'
              ? 'Khớp database thiết bị'
              : config.device.source === 'user'
                ? 'Bạn bổ sung thông số'
                : 'Thuật toán dự phòng'}
          </span>
          <span className="chip">Điểm thiết bị {config.meta.score.toFixed(2)}</span>
        </div>
      </div>

      <div className="result-body">
        <div className="param-list">
          {params.map((param) => (
            <div key={param.key} className={`param-row${editing ? ' is-editing' : ''}`}>
              <div className="param-head">
                <span className="param-name">{param.label}</span>
                <span className="param-game">{param.inGame}</span>
              </div>
              <span className="param-value">
                {param.value}
                <small>/{param.max}</small>
              </span>
              <div className="param-controls">
                <button
                  type="button"
                  className="step-btn"
                  onClick={() => updateParam(param.key, -1)}
                  disabled={!editing || param.value <= param.min}
                  aria-label={`Giảm ${param.label}`}
                >
                  −
                </button>
                <input
                  className="range"
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={1}
                  value={param.value}
                  disabled={!editing}
                  aria-label={`${param.label} — giá trị ${param.value} trên ${param.max}`}
                  onChange={(event) => setParamValue(param.key, Number(event.target.value))}
                />
                <button
                  type="button"
                  className="step-btn"
                  onClick={() => updateParam(param.key, 1)}
                  disabled={!editing || param.value >= param.max}
                  aria-label={`Tăng ${param.label}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="result-side">
          <div className="fire-card">
            <h4>Kích thước nút bắn đề xuất</h4>
            <div className="fire-size">
              <strong>{config.fireButton.size}%</strong>
              <span>{config.fireButton.unit}</span>
            </div>
            <div className="fire-meta">
              <span className="chip">{config.fireButton.position.label}</span>
              <span className="chip">HUD {config.fireButton.fingerCount} ngón</span>
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              {config.fireButton.note}
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: '0.74rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-soft)' }}>
              HUD gợi ý · {hudLayout.label}
            </h4>
            <div style={{ marginTop: 10 }}>
              <HudPreview layout={hudLayout} />
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              {hudLayout.note}
            </p>
          </div>

          <div className="note-box">
            <strong>Thiết bị:</strong> {config.device.resolution} · chip tier {config.device.chipTier}/5 · độ tin cậy{' '}
            {Math.round(config.device.confidence * 100)}%
            <ul className="disclaimer-list">
              {config.device.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {message ? <div className={`form-error`} style={{ margin: '0 26px 16px' }}>{message}</div> : null}
      {saveState === 'saved' ? (
        <div className="form-success" style={{ margin: '0 26px 16px' }}>
          Đã lưu cấu hình vào tài khoản của bạn.
        </div>
      ) : null}

      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={() => void handleCopy()}>
          {copyState === 'copied' ? 'Đã sao chép' : copyState === 'error' ? 'Không sao chép được' : 'Sao chép tất cả'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onRegenerate} disabled={regenerating}>
          {regenerating ? 'Đang tạo lại…' : 'Tạo lại độ nhạy'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setEditing((value) => !value)}>
          {editing ? 'Xong chỉnh sửa' : 'Chỉnh sửa thông số'}
        </button>
        {user ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void handleSave()}
            disabled={saveState === 'saving'}
          >
            {saveState === 'saving' ? 'Đang lưu…' : 'Lưu cấu hình'}
          </button>
        ) : (
          <Link className="btn btn-ghost" to="/dang-nhap">
            Đăng nhập để lưu
          </Link>
        )}
        {adjusted ? <span className="chip is-accent">Đã chỉnh tay</span> : null}
      </div>

      <div style={{ padding: '0 26px 24px' }}>
        <ul className="disclaimer-list">
          {config.meta.disclaimers.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
