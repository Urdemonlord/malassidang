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
    metodologi: 'Metodologi',
    teori: 'Teori',
    hasil: 'Hasil',
    saran: 'Saran',
    umum: 'Umum',
  };

  return (
    <div className="min-h-screen bg-paper text-ink">

      <header className="border-b border-line bg-paper">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-[44px] items-center pr-2 text-secondary hover:text-ink transition-colors">Kembali</Link>
          <h1 className="text-xl font-bold text-ink">Bank Soal Sidang</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-6 mb-6">
          <h2 className="font-semibold text-ink mb-4">Filter Pertanyaan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary mb-2">Bidang Studi</label>
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="w-full px-4 py-3 bg-surface border border-line rounded-lg text-ink focus:border-primary focus:outline-none"
              >
                <option value="" className="bg-surface text-ink">Semua Bidang</option>
                {FIELDS_OF_STUDY.map((field) => (
                  <option key={field} value={field} className="bg-surface text-ink">{field}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-2">Kategori</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-3 bg-surface border border-line rounded-lg text-ink focus:border-primary focus:outline-none"
              >
                <option value="" className="bg-surface text-ink">Semua Kategori</option>
                {QUESTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-surface text-ink">{categoryLabels[cat]}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="bg-surface rounded-[10px] border border-line shadow-subtle p-8 text-center">
              <p className="text-secondary">Tidak ada pertanyaan untuk filter yang dipilih.</p>
            </div>
          ) : (
            filteredQuestions.map((question) => (
              <div key={question.id} className="bg-surface rounded-[10px] border border-line shadow-subtle overflow-hidden hover:border-primary transition-all">
                <button
                  onClick={() => setExpandedQuestion(expandedQuestion === question.id ? null : question.id)}
                  className="w-full p-6 text-left hover:bg-surface transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs bg-[#EAF1FF] text-secondary px-2 py-0.5 rounded">{question.fieldOfStudy}</span>
                        <span className="text-xs bg-[#FFF4DE] text-secondary px-2 py-0.5 rounded">{categoryLabels[question.category]}</span>
                      </div>
                      <p className="font-medium text-ink">{question.question}</p>
                    </div>
                    <span className="text-muted">{expandedQuestion === question.id ? 'Tutup' : 'Buka'}</span>
                  </div>
                </button>

                {expandedQuestion === question.id && (
                  <div className="px-6 pb-6 border-t border-line">
                    <div className="mt-4 space-y-4">
                      <div className="p-4 bg-[#F2FAF6] rounded-lg border border-success/40">
                        <h4 className="font-semibold text-success mb-2">Tips Menjawab</h4>
                        <p className="text-secondary">{question.tips}</p>
                      </div>
                      <div className="p-4 bg-[#F2F7FF] rounded-lg border border-primary/30">
                        <h4 className="font-semibold text-primary mb-2">Contoh Jawaban</h4>
                        <p className="text-secondary">{question.exampleAnswer}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-[#FFFBF0] border border-warning/40 rounded-lg">
          <p className="text-secondary text-sm">
            <strong>Tips:</strong> Gunakan pertanyaan ini sebagai latihan. Coba jawab sendiri dulu sebelum melihat contoh jawaban!
          </p>
        </div>
      </main>
    </div>
  );
}
