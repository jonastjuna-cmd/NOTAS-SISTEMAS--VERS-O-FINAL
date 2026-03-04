import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Settings, Trash2 } from 'lucide-react';
import { Subject, PERIODS } from '../types';

interface SubjectCardProps {
  subject: Subject;
  onClick: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}

export const SubjectCard = ({ subject, onClick, onEdit, onDelete }: SubjectCardProps) => {
  const periodName = PERIODS.find(p => p.id === subject.period)?.name || 'Anual';

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      onClick={onClick}
      className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col group transition-all hover:shadow-lg hover:border-indigo-100 overflow-hidden relative h-full cursor-pointer"
    >
      <div className="p-3.5 flex-1 flex flex-col relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div className="flex flex-col gap-1">
            <div className="w-7 h-7 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 shadow-sm">
              <BookOpen size={14} />
            </div>
            <span className="text-[7px] font-black text-indigo-400 uppercase tracking-tighter bg-indigo-50/50 px-1 rounded">
              {periodName}
            </span>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all translate-y-1 group-hover:translate-y-0 z-20">
            <button 
              onClick={(e) => { e.stopPropagation(); onEdit(e); }}
              className="p-1.5 bg-gray-50 text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition-all shadow-sm"
              title="Editar Disciplina"
            >
              <Settings size={12} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(e); }}
              className="p-1.5 bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all shadow-sm"
              title="Excluir Disciplina"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        <div className="mb-auto">
          <h3 className="text-sm font-black text-gray-900 mb-0.5 leading-tight uppercase tracking-tight line-clamp-2">{subject.name}</h3>
          <div className="flex items-center gap-1 text-gray-400">
            <div className="w-1 h-1 rounded-full bg-indigo-400" />
            <p className="text-[8px] font-black uppercase tracking-widest truncate">Prof. {subject.professor}</p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-50">
          <div className="flex flex-wrap gap-1">
            {subject.classes.slice(0, 3).map(c => (
              <span key={c} className="text-[8px] bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded-md text-gray-600 font-black">
                {c}
              </span>
            ))}
            {subject.classes.length > 3 && (
              <span className="text-[8px] text-gray-400 font-bold">+{subject.classes.length - 3}</span>
            )}
            {subject.classes.length === 0 && (
              <span className="text-[8px] text-gray-300 font-bold italic">Nenhuma</span>
            )}
          </div>
        </div>
      </div>

      <div className="h-1.5 w-full bg-gray-50 relative overflow-hidden">
        <motion.div 
          initial={{ x: '-100%' }}
          whileHover={{ x: '0%' }}
          transition={{ duration: 0.6, ease: "circOut" }}
          className="absolute inset-0 bg-indigo-600"
        />
      </div>
    </motion.div>
  );
};
