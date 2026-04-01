'use client';

import { FiEdit2, FiTrash2, FiMapPin } from 'react-icons/fi';
import VenueTypeTag from './VenueTypeTag';
import styles from './VenueCard.module.css';

export default function VenueCard({ venue, onEdit, onDelete }) {
  const getVenueIcon = (type) => {
    switch (type) {
      case 'Lecture': return '🏫';
      case 'Lab': return '🔬';
      case 'Open Area': return '🏃';
      case 'Off Campus': return '🌍';
      default: return '📍';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'Lecture': return '#3b82f6';
      case 'Lab': return '#a855f7';
      case 'Open Area': return '#22c55e';
      case 'Off Campus': return '#f97316';
      default: return '#6b7280';
    }
  };

  return (
    <div className={styles.card}>
      {/* Top Banner */}
      <div
        className={styles.banner}
        style={{ background: getTypeColor(venue.venue_type) }}
      >
        <div className={styles.icon}>
          {getVenueIcon(venue.venue_type)}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <h3 className={styles.name}>{venue.name}</h3>

        <div className={styles.meta}>
          <VenueTypeTag type={venue.venue_type} />
        </div>

        <div className={styles.subtype}>
          <FiMapPin size={14} />
          <span>{venue.venue_subtype}</span>
        </div>

        {venue.notes && (
          <p className={styles.notes}>{venue.notes}</p>
        )}

        <div className={styles.statusRow}>
          <span className={`${styles.statusBadge} ${styles[venue.status]}`}>
            {venue.status === 'active' ? '✓ Active' : '⊗ Inactive'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <button
          className={`${styles.actionBtn} ${styles.editBtn}`}
          onClick={() => onEdit(venue)}
          title="Edit venue"
        >
          <FiEdit2 size={16} />
        </button>
        <button
          className={`${styles.actionBtn} ${styles.deleteBtn}`}
          onClick={() => onDelete(venue)}
          title="Delete venue"
        >
          <FiTrash2 size={16} />
        </button>
      </div>
    </div>
  );
}