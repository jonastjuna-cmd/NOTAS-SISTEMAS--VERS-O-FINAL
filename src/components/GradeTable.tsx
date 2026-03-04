import React from 'react';
import { motion } from 'motion/react';
import { Download, MessageSquare, X as CloseIcon } from 'lucide-react';
import { Student, Subject, BIMESTERS, Grade, cn, SystemSettings } from '../types';

interface GradeTableProps {
  students: Student[];
  selectedSubject: Subject;
  selectedClass: string;
  selectedBimester: number;
  setSelectedBimester: (id: number) => void;
  updateGrade: (sId: string, subId: string, bId: number, field: keyof Grade, val: number) => void;
  updateComment: (sId: string, subId: string, bId: number, field: string, comment: string) => void;
  updateFinalExam: (sId: string, subId: string, val: number) => void;
  calculateBimesterMedia: (g: Grade | undefined) => number;
  calculateGlobalMedia: (s: Student, subId: string) => number;
  isCurrentBimester: (id: number) => boolean;
  exportPDF: () => void;
  exportRecoveryPDF: (av: 'av1' | 'av2' | 'av3') => void;
  exportFinalExamPDF: (type: 'approved' | 'final_exam') => void;
  settings: SystemSettings;
}

export const GradeTable = ({
  students,
  selectedSubject,
  selectedClass,
  selectedBimester,
  setSelectedBimester,
  updateGrade,
  updateComment,
  updateFinalExam,
  calculateBimesterMedia,
  calculateGlobalMedia,
  isCurrentBimester,
  exportPDF,
  exportRecoveryPDF,
  exportFinalExamPDF,
  settings
}: GradeTableProps) => {
  const [view, setView] = React.useState<'bimester' | 'final'>('bimester');
  const [activeComment, setActiveComment] = React.useState<string | null>(null);
  const filteredStudents = students.filter(s => s.class === selectedClass);

  const formatGrade = (val: string) => {
    if (!val) return '';
    const num = parseFloat(val);
    if (isNaN(num)) return val;
    if (Number.isInteger(num)) return num.toFixed(1);
    return val;
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>, studentId: string, field: keyof Grade | 'finalExam', bimesterId?: number) => {
    const formatted = formatGrade(e.target.value);
    if (formatted !== e.target.value) {
      const val = parseFloat(formatted);
      if (field === 'finalExam') {
        updateFinalExam(studentId, selectedSubject.id, val);
      } else if (bimesterId) {
        updateGrade(studentId, selectedSubject.id, bimesterId, field as keyof Grade, val);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
    >
      <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {BIMESTERS.map(b => (
              <button
                key={b.id}
                onClick={() => {
                  setSelectedBimester(b.id);
                  setView('bimester');
                }}
                className={cn(
                  "px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2",
                  selectedBimester === b.id && view === 'bimester'
                    ? "bg-indigo-600 border-indigo-600 text-white" 
                    : "bg-white border-gray-200 text-gray-500 hover:border-indigo-200",
                  isCurrentBimester(b.id) && selectedBimester !== b.id && view === 'bimester' && "animate-pulse ring-2 ring-indigo-400 ring-offset-2"
                )}
              >
                {b.name}
              </button>
            ))}
            <button
              onClick={() => setView('final')}
              className={cn(
                "px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2",
                view === 'final'
                  ? "bg-red-600 border-red-600 text-white" 
                  : "bg-white border-gray-200 text-red-500 hover:border-red-200"
              )}
            >
              PROVA FINAL
            </button>
          </div>
          {view === 'final' && (
            <button 
              onClick={exportPDF}
              className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
            >
              <Download size={18} />
              Exportar PDF
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Relatórios Específicos:</span>
          {view === 'bimester' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500">Listas de Recuperação:</span>
              {(['av1', 'av2', 'av3'] as const).map(av => (
                <button
                  key={av}
                  onClick={() => exportRecoveryPDF(av)}
                  className="px-4 py-2 bg-orange-50 text-orange-600 rounded-lg text-xs font-black uppercase tracking-tight hover:bg-orange-100 transition-all border border-orange-100"
                >
                  {av.toUpperCase()}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => exportFinalExamPDF('approved')}
                className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-black uppercase tracking-tight hover:bg-emerald-100 transition-all border border-emerald-100"
              >
                Aprovados por Média
              </button>
              <button
                onClick={() => exportFinalExamPDF('final_exam')}
                className="px-4 py-2 bg-amber-50 text-amber-600 rounded-lg text-xs font-black uppercase tracking-tight hover:bg-amber-100 transition-all border border-amber-100"
              >
                Quadro de Prova Final
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {view === 'bimester' ? (
              <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <th className="px-6 py-4 border-b">Estudante</th>
                <th className="px-4 py-4 border-b text-center">AV1</th>
                <th className="px-4 py-4 border-b text-center bg-orange-50/30">REC</th>
                <th className="px-4 py-4 border-b text-center">AV2</th>
                <th className="px-4 py-4 border-b text-center bg-orange-50/30">REC</th>
                <th className="px-4 py-4 border-b text-center">AV3</th>
                <th className="px-4 py-4 border-b text-center bg-orange-50/30">REC</th>
                <th className="px-6 py-4 border-b text-center bg-indigo-50/30">MÉDIA BIM.</th>
              </tr>
            ) : (
              <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <th className="px-6 py-4 border-b">Estudante</th>
                <th className="px-6 py-4 border-b text-center bg-indigo-50/30">MÉDIA GLOBAL</th>
                <th className="px-6 py-4 border-b text-center bg-amber-50/30 text-amber-600">PRECISA NA FINAL</th>
                <th className="px-6 py-4 border-b text-center bg-red-50/30">NOTA DA FINAL</th>
                <th className="px-6 py-4 border-b text-center bg-emerald-50/30">SITUAÇÃO PÓS-FINAL</th>
              </tr>
            )}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredStudents.map(student => {
              const grade = student.grades[selectedSubject.id]?.[selectedBimester];
              const bimesterMedia = calculateBimesterMedia(grade);
              const globalMedia = calculateGlobalMedia(student, selectedSubject.id);
              const finalExam = student.grades[selectedSubject.id]?.finalExam;
              
              const needsFinal = globalMedia > 0 && globalMedia < settings.globalPassingGrade;
              const requiredOnFinal = needsFinal ? Math.max(0, settings.finalExamTarget - globalMedia) : 0;
              const finalAverage = finalExam !== undefined && finalExam !== null ? (globalMedia + finalExam) / 2 : null;
              const isApproved = finalAverage !== null && finalAverage >= settings.globalPassingGrade;

              if (view === 'bimester') {
                return (
                  <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-700">{student.name}</td>
                    {['av1', 'rec1', 'av2', 'rec2', 'av3', 'rec3'].map((field) => (
                      <td key={field} className={cn("px-2 py-4 text-center relative group/cell", field.startsWith('rec') && "bg-orange-50/20")}>
                        <div className="relative inline-block">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            className={cn(
                              "w-16 p-2 text-center font-bold rounded-lg border-2 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400",
                              field.startsWith('rec') ? "border-orange-200 focus:border-orange-400" : "border-gray-100 focus:border-indigo-400"
                            )}
                            value={grade?.[field as keyof Grade] ?? ''}
                            onChange={(e) => updateGrade(student.id, selectedSubject.id, selectedBimester, field as keyof Grade, parseFloat(e.target.value))}
                            onBlur={(e) => handleBlur(e, student.id, field as keyof Grade, selectedBimester)}
                          />
                          
                          {/* Minimized Comment Trigger */}
                          <button 
                            onClick={() => setActiveComment(activeComment === `${student.id}-${field}` ? null : `${student.id}-${field}`)}
                            className={cn(
                              "absolute -right-1 -top-1 p-1 rounded-full transition-all z-20",
                              grade?.comments?.[field] 
                                ? "text-amber-500 opacity-100 scale-110" 
                                : "text-gray-300 opacity-0 group-hover/cell:opacity-100 hover:text-indigo-600"
                            )}
                            title="Comentários"
                          >
                            <MessageSquare size={12} fill={grade?.comments?.[field] ? "currentColor" : "none"} />
                          </button>

                          {/* Comment Popover (Visible when requested) */}
                          {activeComment === `${student.id}-${field}` && (
                            <>
                              <div className="fixed inset-0 z-[90]" onClick={() => setActiveComment(null)} />
                              <div className="absolute left-full top-0 ml-2 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 z-[100] animate-in fade-in zoom-in duration-200">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Observação</span>
                                  <button 
                                    onClick={() => setActiveComment(null)}
                                    className="p-1 hover:bg-gray-100 rounded-lg text-gray-400"
                                  >
                                    <CloseIcon size={14} />
                                  </button>
                                </div>
                                <textarea
                                  placeholder="Adicionar observação sobre esta nota..."
                                  className="w-full p-3 text-xs font-medium border-none focus:ring-0 resize-none bg-gray-50 rounded-xl h-24 placeholder:text-gray-300"
                                  value={grade?.comments?.[field] || ''}
                                  onChange={(e) => updateComment(student.id, selectedSubject.id, selectedBimester, field, e.target.value)}
                                  autoFocus
                                />
                                <div className="mt-3 flex justify-between items-center">
                                  {grade?.comments?.[field] && (
                                    <button 
                                      onClick={() => {
                                        updateComment(student.id, selectedSubject.id, selectedBimester, field, '');
                                        setActiveComment(null);
                                      }}
                                      className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:underline"
                                    >
                                      Excluir
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => setActiveComment(null)}
                                    className="ml-auto bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all"
                                  >
                                    Salvar
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    ))}
                    <td className="px-6 py-4 text-center bg-indigo-50/20">
                      <span className={cn(
                        "text-lg font-black",
                        bimesterMedia >= settings.passingGrade ? "text-emerald-600" : bimesterMedia > 0 ? "text-red-600" : "text-gray-300"
                      )}>
                        {bimesterMedia > 0 ? bimesterMedia.toFixed(1) : '-'}
                      </span>
                    </td>
                  </tr>
                );
              } else {
                return (
                  <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-700">{student.name}</td>
                    <td className="px-6 py-4 text-center bg-indigo-50/20">
                      <span className={cn(
                        "text-lg font-black",
                        globalMedia >= settings.globalPassingGrade ? "text-emerald-600" : globalMedia > 0 ? "text-red-600" : "text-gray-300"
                      )}>
                        {globalMedia > 0 ? globalMedia.toFixed(1) : '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center bg-amber-50/20">
                      {needsFinal ? (
                        <span className="text-lg font-black text-amber-600">
                          {requiredOnFinal.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center bg-red-50/20">
                      {needsFinal ? (
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          className="w-20 p-2 text-center font-bold rounded-lg border-2 border-red-200 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400"
                          value={finalExam ?? ''}
                          onChange={(e) => updateFinalExam(student.id, selectedSubject.id, parseFloat(e.target.value))}
                          onBlur={(e) => handleBlur(e, student.id, 'finalExam')}
                        />
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center bg-emerald-50/20">
                      {finalAverage !== null ? (
                        <div className="flex flex-col items-center">
                          <span className={cn(
                            "text-lg font-black",
                            isApproved ? "text-emerald-600" : "text-red-600"
                          )}>
                            {finalAverage.toFixed(1)}
                          </span>
                          <span className={cn(
                            "text-[10px] font-black uppercase tracking-widest",
                            isApproved ? "text-emerald-500" : "text-red-500"
                          )}>
                            {isApproved ? 'Aprovado' : 'Reprovado'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                  </tr>
                );
              }
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
