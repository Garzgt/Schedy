import styles from './Card.module.css';

/**
 * props:
 *   padding - 'sm' | 'md' (default 'md')
 *   hover   - bool (adds hover effect)
 */
export default function Card({ children, padding = 'md', hover = false, className = '', ...props }) {
  return (
    <div
      className={`${styles.card} ${styles[padding]} ${hover ? styles.hover : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`${styles.header} ${className}`}>{children}</div>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`${styles.body} ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`${styles.cardFooter} ${className}`}>{children}</div>;
}