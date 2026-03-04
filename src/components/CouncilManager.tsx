import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Download, Filter, Search, Users, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { Student, Subject, SystemSettings, SCHOOL_CLASSES } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface CouncilManagerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  subjects: Subject[];
  calculateGlobalMedia: (s: Student, subId: string) => number;
  settings: SystemSettings;
  logAction: (type: string, description: string, professor: string, details?: string) => void;
}

export const CouncilManager = ({ 
  students, 
  setStudents, 
  subjects, 
  calculateGlobalMedia,
  settings,
  logAction
}: CouncilManagerProps) => {
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Council logic: Students with global average below passing in any subject
  const councilStudents = students.filter(s => {
    const matchesClass = selectedClass === 'ALL' || s.class === selectedClass;
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesClass || !matchesSearch) return false;

    return subjects.some(sub => {
      const global = calculateGlobalMedia(s, sub.id);
      const hasGrades = s.grades[sub.id] && Object.keys(s.grades[sub.id]).length > 0;
      
      if (!hasGrades) return false;

      const final = s.grades[sub.id]?.finalExam;
      
      // If global is below passing
      if (global < settings.globalPassingGrade) {
        // If no final exam yet, they are in council (pending)
        if (final === undefined || final === null) return true;
        // If they took final exam, check if they failed the final average
        const finalAvg = (global + final) / 2;
        return finalAvg < settings.finalPassingGrade;
      }
      return false;
    });
  });

  const stats = {
    total: councilStudents.length,
    approved: councilStudents.filter(s => s.councilStatus === 'aprovado').length,
    rejected: councilStudents.filter(s => s.councilStatus === 'reprovado').length,
    pending: councilStudents.filter(s => !s.councilStatus).length
  };

  const exportCouncilReport = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text("ATA DE DELIBERAÇÃO - CONSELHO DE CLASSE", pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data de Emissão: ${new Date().toLocaleDateString('pt-BR')}`, 20, 30);
    if (selectedClass !== 'ALL') {
      doc.text(`Turma: ${selectedClass}`, 20, 35);
    }

    const tableData = councilStudents.map(s => {
      const criticalSubjects = subjects
        .filter(sub => {
          const global = calculateGlobalMedia(s, sub.id);
          const final = s.grades[sub.id]?.finalExam;
          if (global >= settings.globalPassingGrade) return false;
          if (final === undefined || final === null) return true;
          return (global + final) / 2 < settings.finalPassingGrade;
        })
        .map(sub => {
          const global = calculateGlobalMedia(s, sub.id);
          const final = s.grades[sub.id]?.finalExam;
          if (final !== undefined && final !== null) {
            const avg = (global + final) / 2;
            return `${sub.name} (Média: ${avg.toFixed(1)})`;
          }
          return `${sub.name} (Global: ${global.toFixed(1)})`;
        })
        .join(', ');

      return [
        s.name,
        s.class,
        criticalSubjects,
        s.councilStatus?.toUpperCase() || 'PENDENTE'
      ];
    });

    autoTable(doc, {
      startY: 45,
      head: [['Estudante', 'Turma', 'Disciplinas Críticas', 'Decisão']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 8 }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 40;
    doc.line(30, finalY, 90, finalY);
    doc.line(120, finalY, 180, finalY);
    doc.text("Assinatura da Direção", 60, finalY + 5, { align: 'center' });
    doc.text("Assinatura da Coordenação", 150, finalY + 5, { align: 'center' });

    doc.save(`Ata_Conselho_${selectedClass}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">CONSELHO DE CLASSE</h1>
          <p className="text-gray-500">Decisões finais para estudantes com desempenho crítico</p>
        </div>
        <button 
          onClick={exportCouncilReport}
          disabled={councilStudents.length === 0}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={20} />
          Exportar Ata do Conselho
        </button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><Users size={24} /></div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Em Conselho</p>
            <p className="text-2xl font-black">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><CheckCircle2 size={24} /></div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Aprovados</p>
            <p className="text-2xl font-black">{stats.approved}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-2xl"><XCircle size={24} /></div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reprovados</p>
            <p className="text-2xl font-black">{stats.rejected}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl"><AlertCircle size={24} /></div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pendentes</p>
            <p className="text-2xl font-black">{stats.pending}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Buscar estudante..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
          />
        </div>
        <div className="flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-2xl">
          <Filter size={18} className="text-gray-400" />
          <select 
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="bg-transparent border-none focus:ring-0 font-bold text-sm outline-none"
          >
            <option value="ALL">Todas as Turmas</option>
            {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <th className="px-6 py-4">Estudante</th>
                <th className="px-6 py-4">Turma</th>
                <th className="px-6 py-4">Disciplinas Críticas (Média Global)</th>
                <th className="px-6 py-4">Decisão do Conselho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {councilStudents.map(student => (
                <motion.tr 
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  key={student.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="font-bold text-gray-900">{student.name}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-black">ID: {student.id.slice(0, 8)}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold">{student.class}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {subjects.filter(sub => {
                        const global = calculateGlobalMedia(student, sub.id);
                        const final = student.grades[sub.id]?.finalExam;
                        if (global >= settings.globalPassingGrade) return false;
                        if (final === undefined || final === null) return true;
                        return (global + final) / 2 < settings.finalPassingGrade;
                      }).map(sub => {
                        const global = calculateGlobalMedia(student, sub.id);
                        const final = student.grades[sub.id]?.finalExam;
                        const isFailed = final !== undefined && final !== null && (global + final) / 2 < settings.finalPassingGrade;
                        const displayGrade = final !== undefined && final !== null ? (global + final) / 2 : global;
                        
                        return (
                          <span key={sub.id} className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isFailed ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                            {sub.name} ({displayGrade.toFixed(1)})
                            {final !== undefined && final !== null && <span className="ml-1 opacity-70">PF: {final.toFixed(1)}</span>}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select 
                      value={student.councilStatus || ''}
                      onChange={(e) => {
                        const newStatus = e.target.value;
                        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, councilStatus: newStatus } : s));
                        logAction('council_update', `Status de conselho de ${student.name} alterado para ${newStatus || 'Pendente'}`, 'Administrador');
                      }}
                      className={`w-full p-2 rounded-xl border-2 focus:outline-none font-bold text-sm transition-all ${
                        student.councilStatus === 'aprovado' ? 'border-emerald-100 bg-emerald-50 text-emerald-700' :
                        student.councilStatus === 'reprovado' ? 'border-red-100 bg-red-50 text-red-700' :
                        'border-gray-100 bg-white text-gray-700'
                      }`}
                    >
                      <option value="">Pendente</option>
                      <option value="aprovado">Aprovado/a pelo Conselho</option>
                      <option value="reprovado">Reprovado/a pelo Conselho</option>
                      <option value="desistente">Desistente</option>
                      <option value="transferido">Transferido</option>
                      <option value="progressao">Regime de Progressão Parcial</option>
                    </select>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {councilStudents.length === 0 && (
          <div className="py-20 text-center">
            <Users size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-400 font-medium">Nenhum estudante em situação de conselho para os filtros aplicados.</p>
          </div>
        )}
      </div>
    </div>
  );
};
