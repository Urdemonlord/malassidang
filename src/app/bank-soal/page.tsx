'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FIELDS_OF_STUDY, QUESTION_CATEGORIES } from '@/lib/types';
import { SAMPLE_BANK_SOAL } from '@/lib/config';

export default function BankSoalPage() {
  const [selectedField, setSelectedField] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);

  const filteredQuestions = SAMPLE_BANK_SOAL.filter((q) => {
    if (selectedField && q.fieldOfStudy !== selectedField) return false;
    if (selectedCategory && q.category !== selectedCategory) return false;
    return true;
  });

  const categoryLabels: Record<string, string> = {
    metodologi: '📊 Metodologi',
    teori: '📖 Teori',
    hasil: '📈 Hasil',
    saran: '💡 Saran',
    umum: '🎯 Umum',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-amber-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" />
      </div>

      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-purple-300 hover:text-white transition-colors">← Kembali</Link>
          <h1 className="text-xl font-bold text-white">📚 Bank Soal Sidang</h1>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 mb-6">
          <h2 className="font-semibold text-white mb-4">🔍 Filter Pertanyaan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Bidang Studi</label>
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-white/20 rounded-xl text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="" className="bg-slate-800 text-white">Semua Bidang</option>
                {FIELDS_OF_STUDY.map((field) => (
                  <option key={field} value={field} className="bg-slate-800 text-white">{field}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-purple-200 mb-2">Kategori</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-white/20 rounded-xl text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="" className="bg-slate-800 text-white">Semua Kategori</option>
                {QUESTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-slate-800 text-white">{categoryLabels[cat]}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8 text-center">
              <p className="text-purple-300">Tidak ada pertanyaan untuk filter yang dipilih.</p>
            </div>
          ) : (
            filteredQuestions.map((question) => (
              <div key={question.id} className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden hover:border-purple-500/50 transition-all">
                <button
                  onClick={() => setExpandedQuestion(expandedQuestion === question.id ? null : question.id)}
                  className="w-full p-6 text-left hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs bg-purple-500/30 text-purple-200 px-2 py-0.5 rounded">{question.fieldOfStudy}</span>
                        <span className="text-xs bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded">{categoryLabels[question.category]}</span>
                      </div>
                      <p className="font-medium text-white">{question.question}</p>
                    </div>
                    <span className="text-purple-400">{expandedQuestion === question.id ? '▲' : '▼'}</span>
                  </div>
                </button>

                {expandedQuestion === question.id && (
                  <div className="px-6 pb-6 border-t border-white/10">
                    <div className="mt-4 space-y-4">
                      <div className="p-4 bg-green-500/10 rounded-xl border border-green-500/30">
                        <h4 className="font-semibold text-green-400 mb-2">💡 Tips Menjawab</h4>
                        <p className="text-purple-200">{question.tips}</p>
                      </div>
                      <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/30">
                        <h4 className="font-semibold text-blue-400 mb-2">✅ Contoh Jawaban</h4>
                        <p className="text-purple-200">{question.exampleAnswer}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
          <p className="text-amber-200 text-sm">
            💡 <strong>Tips:</strong> Gunakan pertanyaan ini sebagai latihan. Coba jawab sendiri dulu sebelum melihat contoh jawaban!
          </p>
        </div>
      </main>
    </div>
  );
}
