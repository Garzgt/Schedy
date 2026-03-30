import styles from './StatsCard.module.css';

export default function StatsCard({
  label,
  value,
  icon,
  color = 'blue',
  pulse = false,
  suffix = '',
}) {
  return (
    <div className={`${styles.card} ${styles[color]}`}>
      <div className={styles.top}>
        <div className={`${styles.iconWrap} ${styles[`icon_${color}`]}`}>
          {icon}
        </div>
        {pulse && value > 0 && (
          <span className={styles.pulseDot} />
        )}
      </div>
      <div className={styles.value}>
        {value}
        {suffix && <span className={styles.suffix}>{suffix}</span>}
      </div>
      <div className={styles.label}>{label}</div>
    </div>
  );
}