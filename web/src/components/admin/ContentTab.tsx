import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';

export default function ContentTab() {
  const [content, setContent] = useState<Record<string, unknown>>({});
  const [keys, setKeys] = useState<string[]>([]);
  const [activeKey, setActiveKey] = useState('hero');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ content: Record<string, unknown>; editableKeys: string[] }>('/admin/content')
      .then((response) => {
        setContent(response.content);
        setKeys(response.editableKeys);
        const first = response.editableKeys[0] ?? 'hero';
        setActiveKey(first);
        setText(JSON.stringify(response.content[first], null, 2));
      })
      .catch((caught) => setError(errorMessage(caught)));
  }, []);

  const selectKey = (key: string): void => {
    setActiveKey(key);
    setText(JSON.stringify(content[key], null, 2));
    setMessage(null);
    setError(null);
  };

  const save = async (): Promise<void> => {
    setError(null);
    setMessage(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError('JSON không hợp lệ — kiểm tra lại dấu ngoặc và dấu phẩy.');
      return;
    }
    try {
      await api.put(`/admin/content/${activeKey}`, { value: parsed });
      setContent((current) => ({ ...current, [activeKey]: parsed }));
      setMessage(`Đã lưu nội dung "${activeKey}".`);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <div className="panel">
      <h3>Quản lý nội dung website</h3>
      <div className="device-toolbar">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            className={`hud-tab${activeKey === key ? ' is-active' : ''}`}
            onClick={() => selectKey(key)}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="content-editor">
          Nội dung (JSON)
        </label>
        <textarea
          id="content-editor"
          className="input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={14}
          spellCheck={false}
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.8rem' }}
        />
      </div>

      {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}
      {message && <div className="form-success" style={{ marginTop: 12 }}>{message}</div>}

      <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => void save()}>
        Lưu nội dung
      </button>
    </div>
  );
}
