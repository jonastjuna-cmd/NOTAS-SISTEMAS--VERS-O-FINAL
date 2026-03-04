import React from 'react';
import { motion } from 'motion/react';
import { Search, Plus, ArrowLeftRight, Trash2 } from 'lucide-react';
import { Student, SCHOOL_CLASSES } from '../types';

interface StudentManagerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  onAddBulk: (e: React.FormEvent<HTMLFormElement>) => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
  logAction: (type: string, description: string, professor: string, details?: string) => void;
}

export const StudentManager = ({ students, setStudents, onAddBulk, onConfirm, logAction }: StudentManagerProps) => {
  const [search, setSearch] = React.useState('');
  const [transferringStudent, setTransferringStudent] = React.useState<Student | null>(null);
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.class.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">ESTUDANTES</h1>
          <p className="text-gray-500">Gerenciamento de matrículas e turmas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 mb-6">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Plus className="text-indigo-600" />
              Registro Individual
            </h3>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = (formData.get('name') as string).trim().toUpperCase();
                const className = formData.get('class') as string;
                if (name && className) {
                  setStudents(prev => [...prev, {
                    id: crypto.randomUUID(),
                    name,
                    class: className,
                    grades: {},
                    occurrences: []
                  }]);
                  logAction('student_add', `Estudante ${name} adicionado individualmente`, 'Administrador', `Turma: ${className}`);
                  e.currentTarget.reset();
                }
              }} 
              className="space-y-4"
            >
              <select name="class" required className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold text-sm">
                {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input name="name" required placeholder="NOME COMPLETO" className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold uppercase text-sm" />
              <button type="submit" className="w-full py-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-100 transition-all">
                Adicionar Estudante
              </button>
            </form>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 sticky top-8">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Plus className="text-indigo-600" />
              Registro em Massa
            </h3>
            <form onSubmit={onAddBulk} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2">Série/Turma</label>
                <select name="class" required className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-medium">
                  {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-gray-600">Nomes dos Estudantes</label>
                  <button 
                    type="button"
                    onClick={() => {
                      const textarea = document.querySelector('textarea[name="names"]') as HTMLTextAreaElement;
                      if (textarea) {
                        textarea.value = '';
                        textarea.focus();
                      }
                    }}
                    className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded-lg font-bold hover:bg-gray-200 transition-colors"
                  >
                    Limpar Lista
                  </button>
                </div>
                <div className="relative group">
                  <textarea 
                    name="names" 
                    required 
                    rows={12}
                    onPaste={(e) => {
                      const pastedData = e.clipboardData.getData('text');
                      if (pastedData) {
                        const textarea = e.currentTarget;
                        const start = textarea.selectionStart;
                        const end = textarea.selectionEnd;
                        const value = textarea.value;
                        textarea.value = value.substring(0, start) + pastedData + value.substring(end);
                        textarea.selectionStart = textarea.selectionEnd = start + pastedData.length;
                        e.preventDefault();
                      }
                    }}
                    placeholder="1. Clique aqui&#10;2. Use Ctrl+V para colar sua lista&#10;&#10;Exemplo:&#10;JOÃO SILVA&#10;MARIA OLIVEIRA"
                    className="w-full p-4 rounded-2xl border-2 border-gray-100 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold uppercase transition-all bg-gray-50/30 resize-none text-sm leading-relaxed"
                  />
                  <div className="absolute inset-0 pointer-events-none border-2 border-transparent group-focus-within:border-indigo-500/20 rounded-2xl transition-all" />
                </div>
                <p className="mt-3 text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center">
                  Dica: Você pode copiar colunas do Excel e colar diretamente aqui.
                </p>
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                Cadastrar Lista de Estudantes
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Buscar por nome ou turma..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                    <th className="px-6 py-4">Nome</th>
                    <th className="px-6 py-4">Turma</th>
                    <th className="px-6 py-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map(student => (
                    <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-700">{student.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full font-bold text-xs">
                          {student.class}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => setTransferringStudent(student)}
                            className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                            title="Remanejar Turma"
                          >
                            <ArrowLeftRight size={18} />
                          </button>
                          <button 
                            onClick={() => {
                              onConfirm(
                                'Excluir Estudante',
                                `Tem certeza que deseja excluir o estudante ${student.name}? Todos os registros de notas e ocorrências serão apagados.`,
                                () => {
                                  setStudents(prev => prev.filter(s => s.id !== student.id));
                                  logAction('student_delete', `Estudante ${student.name} excluído`, 'Administrador', `Turma: ${student.class}`);
                                }
                              );
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                            title="Excluir Estudante"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredStudents.length === 0 && (
                <div className="py-20 text-center text-gray-400">
                  {search ? 'Nenhum estudante encontrado para esta busca.' : 'Nenhum estudante cadastrado.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Transfer Modal */}
      {transferringStudent && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[120] flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl border border-gray-100"
          >
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-black text-gray-900">REMANEJAR TURMA</h3>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Transferência de Estudante</p>
              </div>
              <button 
                onClick={() => setTransferringStudent(null)}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
              >
                <Trash2 size={24} className="rotate-45" />
              </button>
            </div>

            <div className="bg-indigo-50 p-4 rounded-2xl mb-6">
              <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Estudante:</p>
              <p className="font-bold text-gray-900">{transferringStudent.name}</p>
              <p className="text-xs text-gray-500">Turma Atual: <span className="font-bold">{transferringStudent.class}</span></p>
            </div>

            <div className="space-y-4">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nova Turma</label>
              <div className="grid grid-cols-3 gap-2">
                {SCHOOL_CLASSES.map(c => (
                  <button
                    key={c}
                    onClick={() => {
                      setStudents(prev => prev.map(s => s.id === transferringStudent.id ? { ...s, class: c } : s));
                      logAction('student_add', `Estudante ${transferringStudent.name} remanejado`, 'Administrador', `De ${transferringStudent.class} para ${c}`);
                      setTransferringStudent(null);
                    }}
                    disabled={c === transferringStudent.class}
                    className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                      c === transferringStudent.class 
                        ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                        : 'bg-white border-gray-100 text-gray-600 hover:border-indigo-600 hover:text-indigo-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={() => setTransferringStudent(null)}
              className="w-full mt-8 py-4 bg-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-200 transition-all"
            >
              Cancelar
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};
