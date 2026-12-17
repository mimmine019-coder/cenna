import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { SLIDER_KEYS, type AdminAlgorithm, type AdminPreset } from '../../lib/adminTypes';
import type { PresetKey } from '../../types';

export default function PresetsTab() {
  const [presets, setPresets] = useState<AdminPreset[]>([]);
  const [algorithm, setAlgorithm] = useState<AdminAlgorithm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ presets: AdminPreset[] }>('/admin/presets'),
      api.get<{ settings: AdminAlgorithm }>('/admin/algorithm'),
    ])
      .then(([presetResponse, algorithmResponse]) => {
        setPresets(presetResponse.presets);
        setAlgorithm(algorithmResponse.settings);
      })
      .catch((caught) => setError(errorMessage(caught)));
  }, []);

  const patchPreset = (key: PresetKey, patch: Partial<AdminPreset>): void => {
    setPresets((current) => current.map((preset) => (preset.key === key ? { ...preset, ...patch } : preset)));
  };

  const savePreset = async (preset: AdminPreset): Promise<void> => {
    setError(null);
    setMessage(null);
    try {
      await api.put(`/admin/presets/${preset.key}`, {
        label: preset.label,
        description: preset.description,
        base: preset.base,
        bands: preset.bands,
        fireButtonBase: preset.fireButtonBase,
        hudFingers: preset.hudFingers,
      });
      setMessage(`Đã lưu preset "${preset.label}".`);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const saveAlgorithm = async (): Promise<void> => {
    if (!algorithm) return;
    setError(null);
    setMessage(null);
    try {
      const response = await api.put<{ settings: AdminAlgorithm }>('/admin/algorithm', algorithm);
      setAlgorithm(response.settings);
      setMessage('Đã lưu trọng số thuật toán.');
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  if (!algorithm) {
    return error ? <div className="form-error">{error}</div> : <div className="skeleton" style={{ height: 240 }} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="form-error">{error}</div>}
      {message && <div className="form-success">{message}</div>}

      {presets.map((preset) => (
        <div key={preset.key} className="panel">
          <h3>Preset: {preset.key}</h3>
          <div className="admin-form">
            <div className="field">
              <label className="field-label" htmlFor={`label-${preset.key}`}>
                Tên hiển thị
              </label>
              <input
                id={`label-${preset.key}`}
                className="input"
                value={preset.label}
                onChange={(event) => patchPreset(preset.key, { label: event.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`desc-${preset.key}`}>
                Mô tả
              </label>
              <input
                id={`desc-${preset.key}`}
                className="input"
                value={preset.description}
                onChange={(event) => patchPreset(preset.key, { description: event.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`fire-${preset.key}`}>
                Nút bắn gốc (%)
              </label>
              <input
                id={`fire-${preset.key}`}
                className="input"
                type="number"
                min={20}
                max={100}
                value={preset.fireButtonBase}
                onChange={(event) => patchPreset(preset.key, { fireButtonBase: Number(event.target.value) })}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`fingers-${preset.key}`}>
                HUD gợi ý (ngón)
              </label>
              <input
                id={`fingers-${preset.key}`}
                className="input"
                type="number"
                min={2}
                max={5}
                value={preset.hudFingers}
                onChange={(event) => patchPreset(preset.key, { hudFingers: Number(event.target.value) })}
              />
            </div>
          </div>

          <div className="preset-editor">
            <div className="preset-editor-row hint">
              <span>Thông số</span>
              <span>Giá trị gốc</span>
              <span>Min</span>
              <span>Max</span>
            </div>
            {SLIDER_KEYS.map((slider) => {
              const band = preset.bands[slider.key] ?? [0, 200];
              return (
                <div key={slider.key} className="preset-editor-row">
                  <span>{slider.label}</span>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={200}
                    value={preset.base[slider.key] ?? 0}
                    onChange={(event) =>
                      patchPreset(preset.key, { base: { ...preset.base, [slider.key]: Number(event.target.value) } })
                    }
                    aria-label={`Giá trị gốc ${slider.label}`}
                  />
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={200}
                    value={band[0]}
                    onChange={(event) =>
                      patchPreset(preset.key, {
                        bands: { ...preset.bands, [slider.key]: [Number(event.target.value), band[1]] },
                      })
                    }
                    aria-label={`Min ${slider.label}`}
                  />
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={200}
                    value={band[1]}
                    onChange={(event) =>
                      patchPreset(preset.key, {
                        bands: { ...preset.bands, [slider.key]: [band[0], Number(event.target.value)] },
                      })
                    }
                    aria-label={`Max ${slider.label}`}
                  />
                </div>
              );
            })}
          </div>

          <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => void savePreset(preset)}>
            Lưu preset
          </button>
        </div>
      ))}

      <div className="panel">
        <h3>Trọng số thuật toán</h3>
        <div className="admin-form">
          <div className="field">
            <label className="field-label" htmlFor="alg-base-phone">
              Điểm gốc · điện thoại
            </label>
            <input
              id="alg-base-phone"
              className="input"
              type="number"
              step={0.01}
              min={0}
              max={1}
              value={algorithm.categoryBase.phone}
              onChange={(event) =>
                setAlgorithm({ ...algorithm, categoryBase: { ...algorithm.categoryBase, phone: Number(event.target.value) } })
              }
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="alg-base-tablet">
              Điểm gốc · máy tính bảng
            </label>
            <input
              id="alg-base-tablet"
              className="input"
              type="number"
              step={0.01}
              min={0}
              max={1}
              value={algorithm.categoryBase.tablet}
              onChange={(event) =>
                setAlgorithm({ ...algorithm, categoryBase: { ...algorithm.categoryBase, tablet: Number(event.target.value) } })
              }
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="alg-chip">
              Ảnh hưởng hiệu năng
            </label>
            <input
              id="alg-chip"
              className="input"
              type="number"
              step={0.01}
              min={0}
              max={0.5}
              value={algorithm.chipScale}
              onChange={(event) => setAlgorithm({ ...algorithm, chipScale: Number(event.target.value) })}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="alg-ios">
              Điều chỉnh iOS
            </label>
            <input
              id="alg-ios"
              className="input"
              type="number"
              step={0.01}
              min={-0.2}
              max={0.2}
              value={algorithm.iosNudge}
              onChange={(event) => setAlgorithm({ ...algorithm, iosNudge: Number(event.target.value) })}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="alg-confidence">
              Ngưỡng tin cậy
            </label>
            <input
              id="alg-confidence"
              className="input"
              type="number"
              step={0.05}
              min={0}
              max={1}
              value={algorithm.confidenceFloor}
              onChange={(event) => setAlgorithm({ ...algorithm, confidenceFloor: Number(event.target.value) })}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="alg-amplitude">
              Biên hiệu chỉnh
            </label>
            <input
              id="alg-amplitude"
              className="input"
              type="number"
              step={1}
              min={0}
              max={10}
              value={algorithm.signatureAmplitude}
              onChange={(event) => setAlgorithm({ ...algorithm, signatureAmplitude: Number(event.target.value) })}
            />
          </div>
        </div>

        <div className="preset-editor">
          <div className="preset-editor-row hint">
            <span>Ảnh hưởng thiết bị theo thông số</span>
            <span>Trọng số</span>
            <span />
            <span />
          </div>
          {SLIDER_KEYS.map((slider) => (
            <div key={slider.key} className="preset-editor-row">
              <span>{slider.label}</span>
              <input
                className="input"
                type="number"
                min={0}
                max={120}
                value={algorithm.sliderWeights[slider.key] ?? 0}
                onChange={(event) =>
                  setAlgorithm({
                    ...algorithm,
                    sliderWeights: { ...algorithm.sliderWeights, [slider.key]: Number(event.target.value) },
                  })
                }
                aria-label={`Trọng số ${slider.label}`}
              />
              <span />
              <span />
            </div>
          ))}
        </div>

        <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => void saveAlgorithm()}>
          Lưu trọng số
        </button>
      </div>
    </div>
  );
}
