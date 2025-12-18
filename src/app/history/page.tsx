'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getSessions, deleteSession } from '@/lib/storage';
import type { SimulationSession } from '@/lib/types';

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SimulationSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<SimulationSession | null>(null);

  useEffect(() => {
    const loadedSessions = getSessions();
    loadedSessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setSessions(loadedSessions);
  }, []);

  const handleDelete = (id: string) => {
    if (confirm('Hapus sesi ini?')) {
      deleteSession(id);
      setSessions(sessions.filter((s) => s.id !== id));
      if (selectedSession?.id === id) setSelectedSession(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (selectedSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <header className="border-b border-white/10 backdrop-blur-md bg-white/5">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
            <button onClick={() => setSelectedSession(null)} className="text-purple-300 hover:text-white">← Kembali</button>
            <h1 className="text-xl font-bold text-white">Detail Sesi</h1>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-white">{selectedSession.thesisTitle}</h2>
                <p className="text-purple-300">{selectedSession.fieldOfStudy}</p>
              </div>
              {selectedSession.feedback && (
                <div className="text-center">
                  <div className="text-4xl font-bold bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">
                    {selectedSession.feedback.overallScore}
                  </div>
                  <p className="text-sm text-purple-400">Skor</p>
                </div>
              )}
            </div>
            <div className="flex gap-4 text-sm text-purple-300">
              <span>👤 {selectedSession.personaName}</span>
              <span>📅 {formatDate(selectedSession.createdAt)}</span>
              <span>⏱️ {formatDuration(selectedSession.duration)}</span>
            </div>
          </div>

          {selectedSession.feedback && (
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 mb-6">
              <h3 className="font-semibold text-white mb-4">📋 Feedback</h3>
              {selectedSession.feedback.summary && (
                <p className="text-purple-200 mb-4 p-3 bg-white/5 rounded-xl">{selectedSession.feedback.summary}</p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedSession.feedback.strengths.length > 0 && (
                  <div>
                    <h4 className="font-medium text-green-400 mb-2">✅ Kelebihan</h4>
                    <ul className="space-y-1">
                      {selectedSession.feedback.strengths.map((s, i) => (
                        <li key={i} className="text-sm text-purple-200 pl-3 border-l-2 border-green-500">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedSession.feedback.improvements.length > 0 && (
                  <div>
                    <h4 className="font-medium text-amber-400 mb-2">📝 Perbaikan</h4>
                    <ul className="space-y-1">
                      {selectedSession.feedback.improvements.map((s, i) => (
                        <li key={i} className="text-sm text-purple-200 pl-3 border-l-2 border-amber-500">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h3 className="font-semibold text-white mb-4">💬 Percakapan ({selectedSession.messages.length} pesan)</h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {selectedSession.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-4 py-3 ${
                    msg.role === 'user' ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white' : 'bg-white/10 text-white border border-white/10'
                  }`}>
                    <p className="text-xs opacity-70 mb-1">{msg.role === 'user' ? 'Anda' : selectedSession.personaName}</p>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Link href="/simulation" className="flex-1 py-3 text-center bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90">
              Latihan Lagi
            </Link>
            <button onClick={() => handleDelete(selectedSession.id)} className="px-6 py-3 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 border border-red-500/30">
              Hapus
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <header className="border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-purple-300 hover:text-white">← Kembali</Link>
          <h1 className="text-xl font-bold text-white">📜 Riwayat Latihan</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {sessions.length === 0 ? (
          <div className="text-center py-12 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
            <div className="text-6xl mb-4">📜</div>
            <h3 className="text-xl font-semibold text-white mb-2">Belum ada riwayat latihan</h3>
            <p className="text-purple-300 mb-6">Mulai simulasi sidang untuk melihat riwayat di sini</p>
            <Link href="/simulation" className="inline-block px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90">
              Mulai Simulasi
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 text-center">
                <div className="text-3xl font-bold text-violet-400">{sessions.length}</div>
                <p className="text-sm text-purple-300">Total Sesi</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 text-center">
                <div className="text-3xl font-bold text-green-400">{sessions.filter((s) => s.feedback).length}</div>
                <p className="text-sm text-purple-300">Selesai</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 text-center">
                <div className="text-3xl font-bold text-amber-400">
                  {sessions.filter((s) => s.feedback).length > 0
                    ? Math.round(sessions.filter((s) => s.feedback).reduce((acc, s) => acc + (s.feedback?.overallScore || 0), 0) / sessions.filter((s) => s.feedback).length)
                    : '-'}
                </div>
                <p className="text-sm text-purple-300">Rata-rata Skor</p>
              </div>
            </div>

            <div className="space-y-4">
              {sessions.map((session) => (
                <button
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  className="w-full bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 text-left hover:border-purple-500/50 hover:bg-white/10 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-white line-clamp-1">{session.thesisTitle}</h3>
                      <div className="flex gap-3 mt-1 text-sm text-purple-300">
                        <span>👤 {session.personaName}</span>
                        <span>📅 {formatDate(session.createdAt)}</span>
                      </div>
                    </div>
                    {session.feedback ? (
                      <div className="text-center ml-4">
                        <div className="text-2xl font-bold text-violet-400">{session.feedback.overallScore}</div>
                        <p className="text-xs text-purple-400">Skor</p>
                      </div>
                    ) : (
                      <span className="text-xs bg-amber-500/30 text-amber-200 px-2 py-1 rounded">Belum selesai</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
