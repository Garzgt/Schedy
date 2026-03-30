'use client';

import { useState } from 'react';
import { FiX, FiSearch } from 'react-icons/fi';
import styles from './PrerequisiteSelector.module.css';

export default function PrerequisiteSelector({
  availableSubjects,
  selectedIds,
  onChange,
  currentSubjectId
}) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  // Filter out current subject and already selected
  const filtered = availableSubjects.filter((s) => {
    if (s.id === currentSubjectId) return false;
    const matchSearch =
      s.subject_code.toLowerCase().includes(search.toLowerCase()) ||
      s.title.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const selectedSubjects = availableSubjects.filter((s) =>
    selectedIds.includes(s.id)
  );

  const handleToggle = (subjectId) => {
    if (selectedIds.includes(subjectId)) {
      onChange(selectedIds.filter((id) => id !== subjectId));
    } else {
      onChange([...selectedIds, subjectId]);
    }
  };

  const handleRemove = (subjectId) => {
    onChange(selectedIds.filter((id) => id !== subjectId));
  };

  return (
    <div className={styles.wrapper}>
      <label className={styles.label}>Prerequisites</label>

      {/* Selected Tags */}
      {selectedSubjects.length > 0 && (
        <div className={styles.selectedTags}>
          {selectedSubjects.map((s) => (
            <div key={s.id} className={styles.tag}>
              <span className={styles.tagCode}>{s.subject_code}</span>
              <button
                type="button"
                className={styles.tagRemove}
                onClick={() => handleRemove(s.id)}
              >
                <FiX size={11} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search + Dropdown Toggle */}
      <div className={styles.searchRow}>
        <div className={styles.searchWrapper}>
          <FiSearch size={14} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setIsOpen(true)}
            className={styles.searchInput}
          />
        </div>
      </div>

      {/* Dropdown List */}
      {isOpen && (
        <>
          <div
            className={styles.overlay}
            onClick={() => setIsOpen(false)}
          />
          <div className={styles.dropdown}>
            {filtered.length === 0 ? (
              <div className={styles.empty}>No subjects found</div>
            ) : (
              filtered.map((subject) => {
                const isSelected = selectedIds.includes(subject.id);
                return (
                  <button
                    key={subject.id}
                    type="button"
                    className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                    onClick={() => handleToggle(subject.id)}
                  >
                    <div className={styles.optionLeft}>
                      <span className={styles.optionCode}>{subject.subject_code}</span>
                      <span className={styles.optionTitle}>{subject.title}</span>
                    </div>
                    {isSelected && (
                      <span className={styles.checkmark}>✓</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </>
      )}

      {selectedSubjects.length === 0 && (
        <p className={styles.hint}>No prerequisites selected</p>
      )}
    </div>
  );
}