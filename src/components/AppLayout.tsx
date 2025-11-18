import React from 'react';
import { Navbar } from './Navbar';

export const AppLayout: React.FC<React.PropsWithChildren> = ({ children }) => {
  return (
    <div className="app-shell">
      <Navbar />
      <main style={{ padding: '20px 20px 60px', maxWidth: 1200, margin: '0 auto' }}>
        {children}
      </main>
    </div>
  );
};
