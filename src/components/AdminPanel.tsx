import React, { useState } from 'react';
import { Database, Trash2, Settings, Users, Shield, Plus, AlertCircle, Search } from 'lucide-react';
import { format } from 'date-fns';
import { Subject, Student, SystemSettings } from '../types';
import { StudentManager } from './StudentManager';

interface AdminPanelProps {
  subjects: Subject[];
  students: Student[];
  setSubjects: (s: Subject[]) => void;
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  onAddBulk: (e: React.FormEvent<HTMLFormElement>) => void;
  adminAuth: boolean;
  setAdminAuth: (a: boolean) => void;
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
  actions: any[];
  logAction: (type: string, description: string, professor: string, details?: string) => void;
}

export const AdminPanel = ({ 
  subjects, 
  students, 
  setSubjects, 
  setStudents, 
  onAddBulk,
  adminAuth, 
  setAdminAuth,
  settings,
  setSettings,
  onConfirm,
  actions,
  logAction
}: AdminPanelProps) => {
  const [adminTab, setAdminTab] = useState<'config' | 'students' | 'history'>('config');
  const [historySearch, setHistorySearch] = useState('');

  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState(false);

  if (!adminAuth) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 w-full max-w-md text-center">
          <Settings size={64} className="mx-auto text-indigo-600 mb-6" />
          <h2 className="text-2xl font-black mb-2">Área do Administrador</h2>
          <p className="text-gray-500 mb-8">Digite a senha mestra para acessar o painel de controle.</p>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (adminPassword === (settings.masterPassword || '3534')) {
              setAdminAuth(true);
              setAdminError(false);
            } else {
              setAdminError(true);
              setTimeout(() => setAdminError(false), 2000);
            }
          }}>
            <input 
              type="password" 
              placeholder="Senha Mestra" 
              value={adminPassword}
              onChange={(e) => {
                const val = e.target.value;
                setAdminPassword(val);
                if (val === (settings.masterPassword || '3534')) {
                  setAdminAuth(true);
                  setAdminError(false);
                }
              }}
              className={`w-full p-4 rounded-xl border-2 transition-all focus:outline-none text-center text-2xl tracking-widest mb-2 ${adminError ? 'border-red-500 bg-red-50' : 'border-gray-100 focus:border-indigo-500'}`} 
            />
            {adminError && <p className="text-red-500 text-xs font-bold mb-4 uppercase tracking-widest">Senha Incorreta</p>}
            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all mt-4">Entrar no Painel</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">PAINEL DE CONTROLE</h1>
          <p className="text-gray-500">Gerenciamento central do sistema</p>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100">
          <button 
            onClick={() => setAdminTab('config')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${adminTab === 'config' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-400 hover:text-indigo-600'}`}
          >
            <Shield size={18} />
            Configurações
          </button>
          <button 
            onClick={() => setAdminTab('students')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${adminTab === 'students' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-400 hover:text-indigo-600'}`}
          >
            <Users size={18} />
            Gerenciar Estudantes
          </button>
          <button 
            onClick={() => setAdminTab('history')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${adminTab === 'history' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-400 hover:text-indigo-600'}`}
          >
            <Database size={18} />
            Histórico de Ações
          </button>
        </div>
        <button onClick={() => setAdminAuth(false)} className="text-indigo-600 font-bold hover:underline">Sair do Admin</button>
      </div>

      {adminTab === 'config' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Settings size={32} className="text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-4">Parâmetros de Aprovação</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Bimestral Aprovativa</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.passingGrade}
                  onChange={(e) => setSettings({ ...settings, passingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Global Aprovativa</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.globalPassingGrade}
                  onChange={(e) => setSettings({ ...settings, globalPassingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Aprovativa Pós-Final</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.finalPassingGrade}
                  onChange={(e) => setSettings({ ...settings, finalPassingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Soma para Aprovação Final (Média + Final)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.finalExamTarget}
                  onChange={(e) => setSettings({ ...settings, finalExamTarget: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
                <p className="text-[10px] text-gray-400 mt-1">Ex: 12.0 significa que a média de (Global + Final) deve ser 6.0</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Shield size={32} className="text-amber-600 mb-4" />
            <h3 className="text-xl font-bold mb-4">Gerenciamento de Senhas</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Senha Mestra</label>
                <input 
                  type="text" 
                  value={settings.masterPassword}
                  onChange={(e) => setSettings({ ...settings, masterPassword: e.target.value })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Senha Gestão/Secretaria</label>
                <input 
                  type="text" 
                  value={settings.managementPassword}
                  onChange={(e) => setSettings({ ...settings, managementPassword: e.target.value })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div className="pt-4 border-t border-gray-50">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Senhas das Disciplinas</label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {subjects.map(sub => (
                    <div key={sub.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="text-xs font-bold text-gray-600 truncate mr-2">{sub.name}</span>
                      <input 
                        type="text" 
                        value={sub.password}
                        maxLength={4}
                        onChange={(e) => {
                          const newSubjects = subjects.map(s => s.id === sub.id ? { ...s, password: e.target.value } : s);
                          setSubjects(newSubjects);
                        }}
                        className="w-16 p-1 text-center bg-white border border-gray-200 rounded-lg text-xs font-black tracking-widest"
                      />
                    </div>
                  ))}
                  {subjects.length === 0 && <p className="text-xs text-gray-400 italic">Nenhuma disciplina cadastrada.</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Settings size={32} className="text-indigo-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Visibilidade do Menu</h3>
            <p className="text-gray-500 text-sm mb-6">Controle quais abas estão visíveis para os usuários.</p>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
              <span className="font-bold text-gray-700">Exibir Guia Conselho</span>
              <button 
                onClick={() => setSettings({ ...settings, showCouncilTab: !settings.showCouncilTab })}
                className={`w-14 h-8 rounded-full transition-all relative ${settings.showCouncilTab ? 'bg-indigo-600' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings.showCouncilTab ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Database size={32} className="text-indigo-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Ano Letivo</h3>
            <p className="text-gray-500 text-sm mb-6">Alterne entre anos letivos ou inicie um novo ciclo.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Ano Atual</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={settings.currentYear}
                    onChange={(e) => setSettings({ ...settings, currentYear: e.target.value })}
                    className="flex-1 p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                  />
                </div>
              </div>
              <button 
                onClick={() => {
                  const nextYear = (parseInt(settings.currentYear) + 1).toString();
                  if (isNaN(parseInt(nextYear))) {
                    alert('Ano atual inválido para incremento automático.');
                    return;
                  }
                  onConfirm(
                    'Novo Ano Letivo',
                    `Deseja iniciar o ano letivo de ${nextYear}? Os dados atuais serão preservados e você começará com um sistema limpo para o novo ano.`,
                    () => {
                      setSettings({ ...settings, currentYear: nextYear });
                    }
                  );
                }}
                className="w-full py-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-100 transition-all flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Iniciar Próximo Ano
              </button>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <AlertCircle size={32} className="text-indigo-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Configurações de Ocorrências</h3>
            <p className="text-gray-500 text-sm mb-6">Defina limites para o registro de ocorrências disciplinares.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Limite de Caracteres na Descrição</label>
                <input 
                  type="number" 
                  value={settings.maxOccurrenceChars}
                  onChange={(e) => setSettings({ ...settings, maxOccurrenceChars: parseInt(e.target.value) || 0 })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
                <p className="text-[10px] text-gray-400 mt-1">O valor 0 desativa o limite (não recomendado).</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Database size={32} className="text-indigo-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Backup do Sistema</h3>
            <p className="text-gray-500 text-sm mb-6">Exporte todos os dados do sistema em um arquivo JSON para segurança.</p>
            <button 
              onClick={() => {
                const data = { subjects, students };
                const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `SGE_Backup_${format(new Date(), 'yyyy-MM-dd')}.json`;
                a.click();
              }}
              className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all"
            >
              Gerar Backup Geral
            </button>
          </div>
          
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Trash2 size={32} className="text-red-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Limpeza de Dados</h3>
            <p className="text-gray-500 text-sm mb-6">Remova todos os registros do sistema. Esta ação é irreversível.</p>
            <button 
              onClick={() => {
                onConfirm(
                  'Zerar Sistema',
                  'Tem certeza que deseja apagar TODOS os dados? Esta ação é irreversível.',
                  () => {
                    setSubjects([]);
                    setStudents([]);
                    localStorage.clear();
                    logAction('settings_update', 'SISTEMA ZERADO - Todos os dados foram apagados', 'Administrador');
                    alert('Sistema resetado com sucesso.');
                  }
                );
              }}
              className="w-full py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all"
            >
              Zerar Sistema
            </button>
          </div>
        </div>
      ) : adminTab === 'students' ? (
        <div className="-mx-8">
          <StudentManager students={students} setStudents={setStudents} onAddBulk={onAddBulk} onConfirm={onConfirm} logAction={logAction} />
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-8 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold">Histórico de Ações</h3>
              <p className="text-gray-500 text-sm">Últimas 100 ações registradas no sistema.</p>
            </div>
            <div className="relative w-full md:w-64">
              <input 
                type="text" 
                placeholder="Buscar no histórico..." 
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full p-3 pl-10 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold text-sm"
              />
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  <th className="px-8 py-4">Data/Hora</th>
                  <th className="px-8 py-4">Usuário</th>
                  <th className="px-8 py-4">Ação</th>
                  <th className="px-8 py-4">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {actions
                  .filter(action => 
                    action.description.toLowerCase().includes(historySearch.toLowerCase()) ||
                    action.professor.toLowerCase().includes(historySearch.toLowerCase()) ||
                    (action.details && action.details.toLowerCase().includes(historySearch.toLowerCase()))
                  )
                  .map(action => (
                    <tr key={action.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-8 py-4 text-xs font-medium text-gray-500">
                      {format(new Date(action.timestamp), 'dd/MM/yyyy HH:mm:ss')}
                    </td>
                    <td className="px-8 py-4">
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase">
                        {action.professor}
                      </span>
                    </td>
                    <td className="px-8 py-4">
                      <p className="text-sm font-bold text-gray-900">{action.description}</p>
                    </td>
                    <td className="px-8 py-4">
                      <p className="text-xs text-gray-500">{action.details || '-'}</p>
                    </td>
                  </tr>
                ))}
                {actions.filter(action => 
                  action.description.toLowerCase().includes(historySearch.toLowerCase()) ||
                  action.professor.toLowerCase().includes(historySearch.toLowerCase()) ||
                  (action.details && action.details.toLowerCase().includes(historySearch.toLowerCase()))
                ).length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center text-gray-400 italic">
                      {historySearch ? 'Nenhum resultado encontrado para esta busca.' : 'Nenhuma ação registrada ainda.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
