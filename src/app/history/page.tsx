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
      <div className="min-h-screen bg-paper text-ink">
        <header className="border-b border-line  bg-surface">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
            <button onClick={() => setSelectedSession(null)} className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink">Kembali</button>
            <h1 className="text-xl font-bold text-ink">Detail Sesi</h1>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-ink">{selectedSession.thesisTitle}</h2>
                <p className="text-secondary">{selectedSession.fieldOfStudy}</p>
              </div>
              {selectedSession.feedback && !selectedSession.feedback.evaluationFailed ? (
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary">
                    {selectedSession.feedback.overallScore}
                  </div>
                  <p className="text-sm text-muted">Skor</p>
                </div>
              ) : selectedSession.feedback?.evaluationFailed ? (
                <div className="text-center">
                  <div className="text-lg font-bold text-danger">Evaluasi gagal</div>
                  <p className="text-sm text-muted">Skor tidak tersedia</p>
                </div>
              ) : null}
            </div>
            <div className="flex gap-4 text-sm text-secondary">
              <span>{selectedSession.personaName}</span>
              <span>{formatDate(selectedSession.createdAt)}</span>
              <span>⏱{formatDuration(selectedSession.duration)}</span>
            </div>
          </div>

          {selectedSession.feedback && (
            <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6 mb-6">
              <h3 className="font-semibold text-ink mb-4">Feedback</h3>
              {selectedSession.feedback.summary && (
                <p className="text-secondary mb-4 p-3 bg-surface rounded-lg">{selectedSession.feedback.summary}</p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedSession.feedback.strengths.length > 0 && (
                  <div>
                    <h4 className="font-medium text-success mb-2">Kelebihan</h4>
                    <ul className="space-y-1">
                      {selectedSession.feedback.strengths.map((s, i) => (
                        <li key={i} className="text-sm text-secondary pl-3 border-l-2 border-green-500">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedSession.feedback.improvements.length > 0 && (
                  <div>
                    <h4 className="font-medium text-warning mb-2">Perbaikan</h4>
                    <ul className="space-y-1">
                      {selectedSession.feedback.improvements.map((s, i) => (
                        <li key={i} className="text-sm text-secondary pl-3 border-l-2 border-amber-500">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6">
            <h3 className="font-semibold text-ink mb-4">Percakapan ({selectedSession.messages.length} pesan)</h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {selectedSession.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg px-4 py-3 ${
                    msg.role === 'user' ? 'bg-primary text-white' : 'bg-paper text-ink border border-line'
                  }`}>
                    <p className="text-xs opacity-70 mb-1">{msg.role === 'user' ? 'Anda' : selectedSession.personaName}</p>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Link href="/simulation" className="flex-1 py-3 text-center bg-primary text-white rounded-lg hover:opacity-90">
              Latihan Lagi
            </Link>
            <button onClick={() => handleDelete(selectedSession.id)} className="px-6 py-3 bg-[#FDECEC] text-danger rounded-lg hover:bg-red-500/30 border border-danger/40">
              Hapus
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line  bg-surface">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink">Kembali</Link>
          <h1 className="text-xl font-bold text-ink">Riwayat Latihan</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {sessions.length === 0 ? (
          <div className="text-center py-12 bg-surface rounded-[10px] border border-line shadow-subtle">
            <h3 className="text-xl font-semibold text-ink mb-2">Belum ada riwayat latihan</h3>
            <p className="text-secondary mb-6">Mulai simulasi sidang untuk melihat riwayat di sini</p>
            <Link href="/simulation" className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:opacity-90">
              Mulai Simulasi
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-4 text-center">
                <div className="text-3xl font-bold text-primary">{sessions.length}</div>
                <p className="text-sm text-secondary">Total Sesi</p>
              </div>
              <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-4 text-center">
                <div className="text-3xl font-bold text-success">{sessions.filter((s) => s.feedback && !s.feedback.evaluationFailed).length}</div>
                <p className="text-sm text-secondary">Selesai</p>
              </div>
              <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-4 text-center">
                <div className="text-3xl font-bold text-warning">
                  {sessions.filter((s) => s.feedback && !s.feedback.evaluationFailed).length > 0
                    ? Math.round(sessions.filter((s) => s.feedback && !s.feedback.evaluationFailed).reduce((acc, s) => acc + (s.feedback?.overallScore || 0), 0) / sessions.filter((s) => s.feedback && !s.feedback.evaluationFailed).length)
                    : '-'}
                </div>
                <p className="text-sm text-secondary">Rata-rata Skor</p>
              </div>
            </div>

            <div className="space-y-4">
              {sessions.map((session) => (
                <button
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  className="w-full bg-surface rounded-[10px] border border-line shadow-subtle p-4 text-left hover:border-primary hover:bg-paper transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-ink line-clamp-1">{session.thesisTitle}</h3>
                      <div className="flex gap-3 mt-1 text-sm text-secondary">
                        <span>{session.personaName}</span>
                        <span>{formatDate(session.createdAt)}</span>
                      </div>
                    </div>
                    {session.feedback && !session.feedback.evaluationFailed ? (
                      <div className="text-center ml-4">
                        <div className="text-2xl font-bold text-primary">{session.feedback.overallScore}</div>
                        <p className="text-xs text-muted">Skor</p>
                      </div>
                    ) : session.feedback?.evaluationFailed ? (
                      <span className="text-xs bg-[#FDECEC] text-danger px-2 py-1 rounded">Evaluasi gagal</span>
                    ) : (
                      <span className="text-xs bg-[#FFF4DE] text-secondary px-2 py-1 rounded">Belum selesai</span>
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
