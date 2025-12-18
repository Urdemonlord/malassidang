'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { validatePersona } from '@/lib/validation';
import { PERSONA_TEMPLATES } from '@/lib/config';
import type { ExaminerPersona } from '@/lib/types';

const AVATAR_OPTIONS = ['😠', '😊', '🔍', '🎲', '👨‍🏫', '👩‍🏫', '🧑‍💼', '👴', '👵', '🤓', '😎', '🧐'];

export default function PersonasPage() {
  const { state, saveCustomPersona, deleteCustomPersona } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editingPersona, setEditingPersona] = useState<ExaminerPersona | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('👨‍🏫');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const customPersonas = state.personas.filter((p) => p.isCustom);

  const resetForm = () => {
    setName(''); setDescription(''); setAvatar('👨‍🏫'); setSystemPrompt(''); setErrors({}); setEditingPersona(null);
  };

  const handleEdit = (persona: ExaminerPersona) => {
    setEditingPersona(persona);
    setName(persona.name); setDescription(persona.description); setAvatar(persona.avatar); setSystemPrompt(persona.systemPrompt);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus persona ini?')) deleteCustomPersona(id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validatePersona({ name, systemPrompt });
    if (!validation.isValid) {
      const errorMap: Record<string, string> = {};
      validation.errors.forEach((err) => (errorMap[err.field] = err.message));
      setErrors(errorMap);
      return;
    }

    const now = new Date().toISOString();
    const persona: ExaminerPersona = {
      id: editingPersona?.id || `custom-${Date.now()}`,
      name: name.trim(), description: description.trim(), avatar, type: 'custom',
      systemPrompt: systemPrompt.trim(), isCustom: true,
      createdAt: editingPersona?.createdAt || now, updatedAt: now,
    };
    saveCustomPersona(persona);
    resetForm();
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-purple-300 hover:text-white">← Kembali</Link>
            <h1 className="text-xl font-bold text-white">🎭 Kelola Persona</h1>
          </div>
          {!showForm && (
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90">
              + Buat Persona
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        {showForm ? (
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h2 className="text-xl font-semibold text-white mb-6">{editingPersona ? 'Edit Persona' : 'Buat Persona Baru'}</h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Nama Persona *</label>
                <input
                  type="text" value={name} onChange={(e) => setName(e.target.value)}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl text-white placeholder-white/50 focus:outline-none ${errors.name ? 'border-red-500' : 'border-white/20 focus:border-purple-500'}`}
                  placeholder="Contoh: Dosen Pembimbing Galak"
                />
                {errors.name && <p className="mt-1 text-sm text-red-400">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Deskripsi</label>
                <input
                  type="text" value={description} onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-purple-500"
                  placeholder="Deskripsi singkat tentang persona"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((emoji) => (
                    <button key={emoji} type="button" onClick={() => setAvatar(emoji)}
                      className={`text-2xl p-3 rounded-xl transition-colors ${avatar === emoji ? 'bg-purple-500/30 ring-2 ring-purple-500' : 'bg-white/10 hover:bg-white/20'}`}
                    >{emoji}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Template (opsional)</label>
                <div className="flex flex-wrap gap-2">
                  {PERSONA_TEMPLATES.map((template) => (
                    <button key={template.name} type="button" onClick={() => setSystemPrompt(template.prompt)}
                      className="px-3 py-1 text-sm bg-white/10 hover:bg-white/20 rounded-lg text-purple-200"
                    >{template.name}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-purple-200 mb-2">Behavior Prompt *</label>
                <textarea
                  value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={6}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl text-white placeholder-white/50 focus:outline-none resize-none ${errors.systemPrompt ? 'border-red-500' : 'border-white/20 focus:border-purple-500'}`}
                  placeholder="Instruksi untuk AI tentang bagaimana persona ini harus berperilaku..."
                />
                {errors.systemPrompt && <p className="mt-1 text-sm text-red-400">{errors.systemPrompt}</p>}
              </div>

              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => { resetForm(); setShowForm(false); }} className="px-4 py-2 text-purple-300 hover:text-white">Batal</button>
                <button type="submit" className="px-6 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90">
                  {editingPersona ? 'Simpan Perubahan' : 'Buat Persona'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {customPersonas.length === 0 ? (
              <div className="text-center py-12 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
                <div className="text-6xl mb-4">🎭</div>
                <h3 className="text-xl font-semibold text-white mb-2">Belum ada persona custom</h3>
                <p className="text-purple-300 mb-6">Buat persona dosen penguji sesuai karakteristik dosen Anda</p>
                <button onClick={() => setShowForm(true)} className="px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl hover:opacity-90">
                  Buat Persona Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {customPersonas.map((persona) => (
                  <div key={persona.id} className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 flex items-center justify-between hover:border-purple-500/50 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="text-4xl">{persona.avatar}</div>
                      <div>
                        <h3 className="font-semibold text-white">{persona.name}</h3>
                        <p className="text-sm text-purple-300 line-clamp-1">{persona.description || persona.systemPrompt.slice(0, 50) + '...'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(persona)} className="px-3 py-1.5 text-sm text-purple-300 hover:text-white hover:bg-white/10 rounded-lg">Edit</button>
                      <button onClick={() => handleDelete(persona.id)} className="px-3 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg">Hapus</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
