'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function Home() {
  const [status, setStatus] = useState('Checking connection...');

  useEffect(() => {
    async function testConnection() {
      try {
        const { data, error } = await supabase
          .from('programs')
          .select('*');

        if (error) throw error;
        setStatus(`Connected! Found ${data.length} programs.`);
      } catch (err) {
        setStatus(`Error: ${err.message}`);
      }
    }

    testConnection();
  }, []);

  return (
    <main className="min-h-screen bg-red-900 flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg">
            <span className="text-red-700 font-black text-2xl">PSU</span>
          </div>
          <h1 className="text-white font-black text-5xl tracking-tight">
            SCHEDY
          </h1>
          <p className="text-red-200 text-sm text-center max-w-xs">
            Web-Based Scheduling System
            <br />
            Pampanga State University · Sto. Tomas Campus
          </p>
        </div>

        {/* Connection Status */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-3">
          <h2 className="text-gray-800 font-bold text-lg text-center">
            Supabase Connection Test
          </h2>
          <div className={`rounded-xl p-4 text-center text-sm font-medium ${
            status.startsWith('Connected')
              ? 'bg-green-50 text-green-700'
              : status.startsWith('Error')
              ? 'bg-red-50 text-red-700'
              : 'bg-yellow-50 text-yellow-700'
          }`}>
            {status}
          </div>
        </div>

        <p className="text-red-300 text-xs">
          © 2025 PSU Sto. Tomas Campus
        </p>
      </div>
    </main>
  );
}