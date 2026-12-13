import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface StepperControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue?: (val: number) => string;
  presets?: Array<{ label: string; value: number }>;
  onChange: (next: number) => void;
}

export const StepperControl: React.FC<StepperControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  formatValue,
  presets,
  onChange
}) => {
  const clamp = (v: number) => {
    const rounded = Math.round(v * 1000) / 1000;
    return Math.max(min, Math.min(max, rounded));
  };

  const display = formatValue ? formatValue(value) : String(value);

  return (
    <div className="stepper-box">
      <div className="stepper-header">
        <span className="stepper-label">{label}</span>
        <span className="font-mono stepper-val">{display}</span>
      </div>

      <div className="stepper-controls">
        <button
          type="button"
          className="stepper-btn"
          disabled={value <= min + 0.0001}
          onClick={() => onChange(clamp(value - step))}
          aria-label={`Decrease ${label}`}
        >
          <Minus size={14} />
        </button>

        {presets && presets.length > 0 ? (
          <div className="stepper-presets">
            {presets.map((p) => {
              const isActive = Math.abs(value - p.value) <= step * 0.45;
              return (
                <button
                  key={p.label}
                  type="button"
                  className={`chip ${isActive ? 'active' : ''}`}
                  style={{ minHeight: 28, padding: '2px 8px', fontSize: 11 }}
                  onClick={() => onChange(clamp(p.value))}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="stepper-meter">
            <div
              className="stepper-meter-fill"
              style={{
                width: `${Math.max(4, Math.min(100, ((value - min) / Math.max(0.0001, max - min)) * 100))}%`
              }}
            />
          </div>
        )}

        <button
          type="button"
          className="stepper-btn"
          disabled={value >= max - 0.0001}
          onClick={() => onChange(clamp(value + step))}
          aria-label={`Increase ${label}`}
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
};
