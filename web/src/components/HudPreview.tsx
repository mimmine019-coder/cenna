import type { HudLayout } from '../types';

interface HudPreviewProps {
  layout: HudLayout;
}

/** Renders one HUD finger layout inside a phone frame. */
export default function HudPreview({ layout }: HudPreviewProps) {
  return (
    <div className="hud-stage">
      <div className="phone-mock" style={{ transform: 'none' }}>
        <div className="mock-map" />
        <span className="mock-label">{layout.label}</span>
        {layout.controls.map((control, index) => (
          <span
            key={control.id}
            className={`hud-dot${control.id === 'fire' ? ' is-primary' : ''}`}
            style={{
              left: `${control.x}%`,
              top: `${control.y}%`,
              width: `${control.size}%`,
              aspectRatio: '1 / 1',
            }}
            title={control.label}
            aria-label={control.label}
          >
            {control.id === 'fire' ? 'BẮN' : index + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
