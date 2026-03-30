'use client';

import { useState } from 'react';
import styles from './SubjectColorPicker.module.css';

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#ec4899', '#f43f5e', '#64748b',
  '#90CAF9', '#B39DDB', '#80CBC4', '#FFB74D',
  '#29B6F6', '#FF5252', '#FFEB3B', '#607D8B',
];

export default function SubjectColorPicker({ label, value, onChange, name }) {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (color) => {
    onChange({ target: { name, value: color } });
    setIsOpen(false);
  };

  return (
    <div className={styles.wrapper}>
      {label && <label className={styles.label}>{label}</label>}

      <div className={styles.pickerRow}>
        {/* Preview + Toggle */}
        <button
          type="button"
          className={styles.previewBtn}
          onClick={() => setIsOpen((prev) => !prev)}
          style={{ background: value }}
        >
          <span className={styles.previewHex}>{value}</span>
        </button>

        {/* Native color input for custom color */}
        <div className={styles.customInputWrapper}>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange({ target: { name, value: e.target.value } })}
            className={styles.nativeColor}
            title="Pick custom color"
          />
          <span className={styles.customLabel}>Custom</span>
        </div>
      </div>

      {/* Preset Colors Palette */}
      {isOpen && (
        <div className={styles.palette}>
          <p className={styles.paletteTitle}>Preset Colors</p>
          <div className={styles.presetGrid}>
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`${styles.presetBtn} ${value === color ? styles.selected : ''}`}
                style={{ background: color }}
                onClick={() => handleSelect(color)}
                title={color}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}