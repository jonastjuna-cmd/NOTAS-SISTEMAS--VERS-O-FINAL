import React, { useState } from 'react';
import { AlertCircle, Edit2, Trash2, X } from 'lucide-react';
import { format, isWithinInterval, parseISO } from 'date-fns';
import { Student, Subject, Occurrence, SCHOOL_CLASSES, SystemSettings, BIMESTERS } from '../types';

interface OccurrenceManagerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  subjects: Subject[];
  settings: SystemSettings;
  onOpenPasswordModal: (title: string, password: string, onConfirm: () => void) => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
  logAction: (type: string, description: string, professor: string, details?: string) => void;
}

export const OccurrenceManager = ({ 
  students, 
  setStudents, 
  subjects, 
  settings,
  onOpenPasswordModal,
  onConfirm,
  logAction
}: OccurrenceManagerProps) => {
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [editingOccurrence, setEditingOccurrence] = useState<(Occurrence & { studentId: string }) | null>(null);
  const [newDescription, setNewDescription] = useState('');

  const getCurrentBimesterId = () => {
    const now = new Date();
    const current = BIMESTERS.find(b => 
      isWithinInterval(now, { start: parseISO(b.start), end: parseISO(b.end) })
    );
    return current?.id || 1;
  };

  const handleAddOccurrence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const studentId = formData.get('studentId') as string;
    const subjectId = formData.get('subjectId') as string;
    
    const isManagement = subjectId === 'management';
    const subject = isManagement ? null : subjects.find(s => s.id === subjectId);
    
    if (!isManagement && !subject) return;

    const password = isManagement ? (settings.managementPassword || '2026') : subject!.password;

    onOpenPasswordModal(isManagement ? "Senha de Gestão" : "Senha da Disciplina", password, () => {
      const newOcc: Occurrence = {
        id: crypto.randomUUID(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        professor: formData.get('professor') as string,
        subjectId,
        description: formData.get('description') as string,
        bimesterId: Number(formData.get('bimesterId'))
      };
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, occurrences: [...s.occurrences, newOcc] } : s));
      const student = students.find(s => s.id === studentId);
      logAction('occurrence_add', `Ocorrência registrada para ${student?.name}`, newOcc.professor, `Bimestre: ${newOcc.bimesterId}`);
      (e.target as HTMLFormElement).reset();
      setNewDescription('');
      setSelectedClass('');
    });
  };

  const handleUpdateOccurrence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingOccurrence) return;

    const formData = new FormData(e.currentTarget);
    const subjectId = editingOccurrence.subjectId;
    const isManagement = subjectId === 'management';
    const subject = isManagement ? null : subjects.find(s => s.id === subjectId);
    
    if (!isManagement && !subject) return;

    const password = isManagement ? (settings.managementPassword || '2026') : subject!.password;

    onOpenPasswordModal(isManagement ? "Senha de Gestão" : "Senha da Disciplina", password, () => {
      const updatedOcc: Occurrence = {
        ...editingOccurrence,
        professor: formData.get('professor') as string,
        description: formData.get('description') as string,
        bimesterId: Number(formData.get('bimesterId'))
      };

      setStudents(prev => prev.map(s => 
        s.id === editingOccurrence.studentId 
          ? { ...s, occurrences: s.occurrences.map(o => o.id === updatedOcc.id ? updatedOcc : o) } 
          : s
      ));
      const student = students.find(s => s.id === editingOccurrence.studentId);
      logAction('occurrence_add', `Ocorrência de ${student?.name} atualizada`, updatedOcc.professor, `Bimestre: ${updatedOcc.bimesterId}`);
      setEditingOccurrence(null);
    });
  };

  const handleDeleteOccurrence = (studentId: string, occurrenceId: string, subjectId: string) => {
    const isManagement = subjectId === 'management';
    const subject = isManagement ? null : subjects.find(s => s.id === subjectId);
    if (!isManagement && !subject) return;

    const password = isManagement ? (settings.managementPassword || '2026') : subject!.password;

    onConfirm(
      "Excluir Ocorrência",
      `Tem certeza que deseja excluir esta ocorrência? Esta ação requer a senha de ${isManagement ? 'gestão' : 'disciplina'}.`,
      () => {
        onOpenPasswordModal(isManagement ? "Senha de Gestão" : "Senha da Disciplina", password, () => {
          setStudents(prev => prev.map(s => 
            s.id === studentId 
              ? { ...s, occurrences: s.occurrences.filter(o => o.id !== occurrenceId) } 
              : s
          ));
          const student = students.find(s => s.id === studentId);
          logAction('occurrence_delete', `Ocorrência de ${student?.name} excluída`, 'Administrador');
        });
      }
    );
  };

  const [historyFilter, setHistoryFilter] = useState<string>('');
  const [bimesterFilter, setBimesterFilter] = useState<string>('');

  const filteredStudents = selectedClass 
    ? students.filter(s => s.class === selectedClass)
    : students;

  const allOccurrences = students.flatMap(s => 
    s.occurrences.map(o => ({ ...o, studentId: s.id, studentName: s.name, studentClass: s.class }))
  ).filter(occ => {
    const matchesClass = !historyFilter || occ.studentClass === historyFilter;
    const matchesBimester = !bimesterFilter || occ.bimesterId === Number(bimesterFilter);
    return matchesClass && matchesBimester;
  }).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900">OCORRÊNCIAS</h1>
          <p className="text-gray-500">Registro de comportamento e eventos disciplinares</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <AlertCircle className="text-indigo-600" />
                {editingOccurrence ? 'Editar Ocorrência' : 'Nova Ocorrência'}
              </h3>
              {editingOccurrence && (
                <button 
                  onClick={() => setEditingOccurrence(null)}
                  className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
                >
                  <X size={20} />
                </button>
              )}
            </div>
            
            <form onSubmit={editingOccurrence ? handleUpdateOccurrence : handleAddOccurrence} className="space-y-4">
              {!editingOccurrence && (
                <>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Turma</label>
                    <select 
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm"
                    >
                      <option value="">Todas as Turmas</option>
                      {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Estudante</label>
                    <select name="studentId" required className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm">
                      <option value="">Selecionar Estudante</option>
                      {filteredStudents.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Disciplina</label>
                    <select name="subjectId" required className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm">
                      <option value="management">GESTÃO/SECRETARIA</option>
                      {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Bimestre</label>
                <select 
                  name="bimesterId" 
                  required 
                  defaultValue={editingOccurrence?.bimesterId || getCurrentBimesterId()}
                  key={editingOccurrence?.id || 'new-bim'}
                  className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm"
                >
                  <option value="">Selecionar Bimestre</option>
                  {BIMESTERS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              
              {editingOccurrence && (
                <div className="p-4 bg-indigo-50 rounded-2xl mb-4">
                  <p className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-1">Editando para:</p>
                  <p className="font-bold text-gray-900">{editingOccurrence.studentName}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {editingOccurrence.subjectId === 'management' ? 'GESTÃO/SECRETARIA' : subjects.find(s => s.id === editingOccurrence.subjectId)?.name}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2">Professor</label>
                <input 
                  name="professor" 
                  required 
                  defaultValue={editingOccurrence?.professor || ''}
                  key={editingOccurrence?.id || 'new'}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-medium" 
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-gray-600">Descrição</label>
                  {settings.maxOccurrenceChars > 0 && (
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      {editingOccurrence ? editingOccurrence.description.length : newDescription.length} / {settings.maxOccurrenceChars}
                    </span>
                  )}
                </div>
                <textarea 
                  name="description" 
                  required 
                  rows={4} 
                  maxLength={settings.maxOccurrenceChars > 0 ? settings.maxOccurrenceChars : undefined}
                  value={editingOccurrence ? editingOccurrence.description : newDescription}
                  onChange={(e) => {
                    if (editingOccurrence) {
                      setEditingOccurrence({ ...editingOccurrence, description: e.target.value });
                    } else {
                      setNewDescription(e.target.value);
                    }
                  }}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-medium resize-none" 
                />
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                {editingOccurrence ? 'Salvar Alterações' : 'Registrar Ocorrência'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center gap-4">
              <h3 className="text-xl font-bold whitespace-nowrap">Histórico</h3>
              <div className="flex gap-2 flex-1 justify-end">
                <select 
                  value={bimesterFilter}
                  onChange={(e) => setBimesterFilter(e.target.value)}
                  className="p-2 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold text-xs"
                >
                  <option value="">Todos os Bimestres</option>
                  {BIMESTERS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <select 
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  className="p-2 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold text-xs"
                >
                  <option value="">Todas as Turmas</option>
                  {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {allOccurrences.map(occ => (
                <div key={occ.id} className="p-6 hover:bg-gray-50 transition-colors group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">{occ.date}</span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-[9px] font-black uppercase tracking-tighter">
                          {BIMESTERS.find(b => b.id === occ.bimesterId)?.name}
                        </span>
                      </div>
                      <h4 className="font-bold text-lg">{occ.studentName} <span className="text-gray-400 font-medium">({occ.studentClass})</span></h4>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        {occ.subjectId === 'management' ? 'GESTÃO/SECRETARIA' : subjects.find(s => s.id === occ.subjectId)?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500">Prof. {occ.professor}</span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setEditingOccurrence(occ)}
                          className="p-2 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteOccurrence(occ.studentId, occ.id, occ.subjectId)}
                          className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="text-gray-600">{occ.description}</p>
                </div>
              ))}
              {allOccurrences.length === 0 && (
                <div className="py-20 text-center text-gray-400">Nenhuma ocorrência registrada.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
