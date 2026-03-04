import React from 'react';
import { motion } from 'motion/react';
import { 
  BookOpen, 
  Users, 
  BarChart3, 
  FileText, 
  AlertCircle, 
  Settings, 
  GraduationCap,
  Menu,
  ChevronRight,
  Printer
} from 'lucide-react';
import { cn } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  showCouncilTab: boolean;
}

export const Sidebar = ({ 
  activeTab, 
  setActiveTab, 
  isSidebarOpen, 
  setIsSidebarOpen,
  showCouncilTab
}: SidebarProps) => {
  const menuItems = [
    { id: 'home', icon: BookOpen, label: 'Disciplinas', animated: true },
    { id: 'occurrences', icon: AlertCircle, label: 'Ocorrências' },
    { id: 'stats', icon: BarChart3, label: 'Desempenho' },
    { id: 'reports', icon: Printer, label: 'Boletins' },
    { id: 'council', icon: FileText, label: 'Conselho', hidden: !showCouncilTab },
    { id: 'admin', icon: Settings, label: 'Administrador' },
  ].filter(item => !item.hidden);

  return (
    <motion.aside 
      initial={false}
      animate={{ width: isSidebarOpen ? 280 : 80 }}
      className="bg-white border-r border-gray-100 flex flex-col sticky top-0 h-screen z-50 shadow-2xl shadow-gray-100/50"
    >
      <div className="p-6 flex items-center gap-4 border-b border-gray-50">
        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shrink-0 overflow-hidden">
          <img 
            src="https://aistudio.google.com/app/u/0/view_image?image_id=8K0pY9S" 
            alt="Logo ECIT" 
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://api.dicebear.com/7.x/initials/svg?seed=ECIT";
            }}
          />
        </div>
        {isSidebarOpen && (
          <div className="overflow-hidden whitespace-nowrap">
            <h2 className="font-black text-lg leading-tight">SISTEMA DE NOTAS</h2>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">ECIT DR. JOSÉ DUARTE FILHO</p>
          </div>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
            }}
            className={cn(
              "w-full flex items-center gap-4 p-4 rounded-2xl transition-all font-bold group relative overflow-hidden",
              activeTab === item.id 
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" 
                : "text-gray-400 hover:bg-gray-50 hover:text-indigo-600",
              item.animated && "hover:scale-[1.02] active:scale-[0.98]"
            )}
          >
            {item.animated && activeTab !== item.id && (
              <motion.div 
                animate={{ opacity: [0.1, 0.3, 0.1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute inset-0 bg-indigo-100"
              />
            )}
            <item.icon size={24} className={cn("relative z-10", activeTab === item.id ? "text-white" : "group-hover:text-indigo-600")} />
            {isSidebarOpen && <span className="relative z-10">{item.label}</span>}
          </button>
        ))}
      </nav>

      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="p-6 border-t border-gray-50 text-gray-400 hover:text-indigo-600 transition-colors flex items-center justify-center"
      >
        {isSidebarOpen ? <Menu size={24} /> : <ChevronRight size={24} />}
      </button>
    </motion.aside>
  );
};
