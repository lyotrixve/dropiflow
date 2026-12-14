import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, LogIn, Loader2 } from 'lucide-react';

export default function McpModal({ isOpen, onClose, mcpStatus, onUpdateMcp }) {
  const [connecting, setConnecting] = useState(false);
  const [oauthError, setOauthError] = useState(null);

  useEffect(() => {
    function handleMessage(event) {
      if (!event.data || typeof event.data !== 'object') return;
      if (event.data.type === 'DROPI_OAUTH_SUCCESS' && event.data.access_token) {
        setConnecting(false);
        setOauthError(null);
        onUpdateMcp({ mode: 'live', token: event.data.access_token });
        onClose();
      } else if (event.data.type === 'DROPI_OAUTH_ERROR') {
        setConnecting(false);
        setOauthError(event.data.error || 'No se completó el inicio de sesión.');
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onUpdateMcp, onClose]);

  if (!isOpen) return null;

  async function handleOAuthLogin() {
    setConnecting(true);
    setOauthError(null);
    try {
      const res = await fetch('/api/oauth/start');
      const data = await res.json();
      if (!res.ok || !data.authUrl) {
        throw new Error(data.error || 'No se pudo abrir la ventana de Dropi');
      }
      const popup = window.open(data.authUrl, 'dropi_oauth', 'width=520,height=680');
      if (!popup) {
        setConnecting(false);
        setOauthError('Tu navegador bloqueó la ventana emergente. Permite ventanas emergentes e intenta de nuevo.');
      }
    } catch (err) {
      setConnecting(false);
      setOauthError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Conectar tu cuenta de Dropi</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs text-slate-600">
          {mcpStatus.mode === 'live' ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-700 font-medium">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div>Tu cuenta de Dropi ya está conectada en tiempo real.</div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 leading-relaxed text-slate-600">
              Inicia sesión con tu cuenta de Dropi para leer tus productos, envíos y pedidos reales. Si aún no tienes pedidos, puedes seguir usando el <strong>Modo de prueba</strong>.
            </div>
          )}

          <button
            onClick={handleOAuthLogin}
            disabled={connecting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
          >
            {connecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Esperando que inicies sesión...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Conectar mi cuenta de Dropi
              </>
            )}
          </button>

          {oauthError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{oauthError}</span>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            onClick={() => {
              onUpdateMcp({ mode: 'simulation', token: '' });
              onClose();
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Usar Modo de prueba
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
