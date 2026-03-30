import './globals.css';

export const metadata = {
  title: 'SCHEDY - Scheduling System for PSU Sto. Tomas Campus',
  description: 'Web-Based Scheduling System for PSU Sto. Tomas Campus',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}