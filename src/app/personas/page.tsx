'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/context';
import { validatePersona } from '@/lib/validation';
import { PERSONA_TEMPLATES } from '@/lib/config';
import type { ExaminerPersona, PersonaGender } from '@/lib/types';
import { resolvePersonaGender } from '@/lib/persona';
import { Monogram, PersonaAvatar } from '@/components/ui';

export default function PersonasPage() {
  const { state, saveCustomPersona, deleteCustomPersona } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editingPersona, setEditingPersona] = useState<ExaminerPersona | null>(null);

  const [name, setName] = useState('');
  const [gender, setGender] = useState<PersonaGender>('female');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const customPersonas = state.personas.filter((p) => p.isCustom);

  const resetForm = () => {
    setName(''); setGender('female'); setDescription(''); setAvatar(''); setSystemPrompt(''); setErrors({}); setEditingPersona(null);
  };

  const handleEdit = (persona: ExaminerPersona) => {
    setEditingPersona(persona);
    setName(persona.name); setGender(resolvePersonaGender(persona)); setDescription(persona.description); setAvatar(persona.avatar); setSystemPrompt(persona.systemPrompt);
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
      name: name.trim(), gender, description: description.trim(), avatar, type: 'custom',
      systemPrompt: systemPrompt.trim(), isCustom: true,
      createdAt: editingPersona?.createdAt || now, updatedAt: now,
    };
    saveCustomPersona(persona);
    resetForm();
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-paper text-ink">

      <header className="border-b border-line bg-paper">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink">Kembali</Link>
            <h1 className="text-xl font-bold text-ink">Kelola Persona</h1>
          </div>
          {!showForm && (
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90">
              + Buat Persona
            </button>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {showForm ? (
          <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6">
            <h2 className="text-xl font-semibold text-ink mb-6">{editingPersona ? 'Edit Persona' : 'Buat Persona Baru'}</h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-secondary mb-2">Nama Persona *</label>
                <input
                  type="text" value={name} onChange={(e) => setName(e.target.value)}
                  className={`w-full px-4 py-3 bg-paper border rounded-lg text-ink placeholder:text-muted focus:outline-none ${errors.name ? 'border-danger' : 'border-line focus:border-primary'}`}
                  placeholder="Contoh: Dosen Pembimbing Galak"
                />
                {errors.name && <p className="mt-1 text-sm text-danger">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="persona-gender" className="block text-sm font-medium text-secondary mb-2">Suara Penguji *</label>
                <select
                  id="persona-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as PersonaGender)}
                  className="w-full px-4 py-3 bg-paper border border-line rounded-lg text-ink focus:outline-none focus:border-primary"
                >
                  <option value="female">Perempuan</option>
                  <option value="male">Laki-laki</option>
                </select>
                <p className="mt-1 text-xs text-muted">Suara penguji mengikuti pilihan ini.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary mb-2">Deskripsi</label>
                <input
                  type="text" value={description} onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-paper border border-line rounded-lg text-ink placeholder:text-muted focus:outline-none focus:border-primary"
                  placeholder="Deskripsi singkat tentang persona"
                />
              </div>


              <div>
                <label className="block text-sm font-medium text-secondary mb-2">Template (opsional)</label>
                <div className="flex flex-wrap gap-2">
                  {PERSONA_TEMPLATES.map((template) => (
                    <button key={template.name} type="button" onClick={() => setSystemPrompt(template.prompt)}
                      className="px-3 py-1 text-sm bg-paper hover:bg-paper rounded-lg text-secondary"
                    >{template.name}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary mb-2">Behavior Prompt *</label>
                <textarea
                  value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={6}
                  className={`w-full px-4 py-3 bg-paper border rounded-lg text-ink placeholder:text-muted focus:outline-none resize-none ${errors.systemPrompt ? 'border-danger' : 'border-line focus:border-primary'}`}
                  placeholder="Instruksi untuk AI tentang bagaimana persona ini harus berperilaku..."
                />
                {errors.systemPrompt && <p className="mt-1 text-sm text-danger">{errors.systemPrompt}</p>}
              </div>

              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => { resetForm(); setShowForm(false); }} className="px-4 py-2 text-secondary hover:text-ink">Batal</button>
                <button type="submit" className="px-6 py-2 bg-primary text-white rounded-lg hover:opacity-90">
                  {editingPersona ? 'Simpan Perubahan' : 'Buat Persona'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {customPersonas.length === 0 ? (
              <div className="text-center py-12 bg-surface rounded-[10px] border border-line shadow-subtle">
                <div className="mb-4 flex justify-center"><Monogram name="Persona" size="lg" /></div>
                <h3 className="text-xl font-semibold text-ink mb-2">Belum ada persona custom</h3>
                <p className="text-secondary mb-6">Buat persona dosen penguji sesuai karakteristik dosen Anda</p>
                <button onClick={() => setShowForm(true)} className="px-6 py-3 bg-primary text-white rounded-lg hover:opacity-90">
                  Buat Persona Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {customPersonas.map((persona) => (
                  <div key={persona.id} className="bg-surface rounded-[10px] border border-line shadow-subtle p-4 flex items-center justify-between hover:border-primary transition-all">
                    <div className="flex items-center gap-4">
                      <PersonaAvatar personaId={persona.id} name={persona.name} size="lg" />
                      <div>
                        <h3 className="font-semibold text-ink">{persona.name}</h3>
                        <p className="text-sm text-secondary line-clamp-1">{resolvePersonaGender(persona) === 'male' ? 'Suara laki-laki' : 'Suara perempuan'}{persona.description ? ` • ${persona.description}` : ''}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(persona)} className="px-3 py-1.5 text-sm text-secondary hover:text-ink hover:bg-paper rounded-lg">Edit</button>
                      <button onClick={() => handleDelete(persona.id)} className="px-3 py-1.5 text-sm text-danger hover:text-danger hover:bg-[#FDECEC] rounded-lg">Hapus</button>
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
