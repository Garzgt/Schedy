import './globals.css';

export const metadata = {
  title: 'SCHEDY',
  description: 'Web-Based Scheduling System for PSU Sto. Tomas Campus',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}