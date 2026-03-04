import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Printer, Search, Filter, CheckCircle2, Circle, Download, User, School, Settings } from 'lucide-react';
import { Student, Subject, SCHOOL_CLASSES, BIMESTERS, Grade, SystemSettings, cn } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ReportManagerProps {
  students: Student[];
  subjects: Subject[];
  calculateBimesterMedia: (grade: Grade | undefined) => number;
  calculateGlobalMedia: (student: Student, subjectId: string) => number;
  settings: SystemSettings;
}

export const ReportManager = ({
  students,
  subjects,
  calculateBimesterMedia,
  calculateGlobalMedia,
  settings
}: ReportManagerProps) => {
  const [schoolName, setSchoolName] = useState('ECIT DR. JOSÉ DUARTE FILHO');
  const [tutorName, setTutorName] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedBimester, setSelectedBimester] = useState<number>(0); // 0 = All
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);

  const filteredStudents = students.filter(s => {
    const matchesClass = selectedClass === 'all' || s.class === selectedClass;
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesClass && matchesSearch;
  });

  const toggleStudent = (id: string) => {
    setSelectedStudents(prev => 
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedStudents.length === filteredStudents.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(filteredStudents.map(s => s.id));
    }
  };

  const generatePDF = (ids: string[]) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    ids.forEach((id, index) => {
      const student = students.find(s => s.id === id);
      if (!student) return;

      if (index > 0) doc.addPage();

      // Header
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, pageWidth, 40, 'F');
      
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(schoolName.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
      
      doc.setFontSize(12);
      doc.text("BOLETIM DE DESEMPENHO ESCOLAR", pageWidth / 2, 25, { align: 'center' });
      
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.5);
      doc.line(20, 32, pageWidth - 20, 32);

      // Student Info
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text("ESTUDANTE:", 20, 45);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.text(student.name, 45, 45);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text("SÉRIE/TURMA:", 20, 52);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.text(student.class, 50, 52);

      if (tutorName) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text("TUTOR(A):", 120, 52);
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'bold');
        doc.text(tutorName.toUpperCase(), 140, 52);
      }

      // Group subjects by area
      const tableData: any[] = [];
      const KNOWLEDGE_AREAS = {
        "LINGUAGENS": ["LÍNGUA PORTUGUESA", "LÍNGUA INGLESA", "EDUCAÇÃO FÍSICA", "ARTE"],
        "MATEMÁTICA": ["MATEMÁTICA"],
        "CIÊNCIAS DA NATUREZA": ["BIOLOGIA", "FÍSICA", "QUÍMICA"],
        "CIÊNCIAS HUMANAS": ["HISTÓRIA", "GEOGRAFIA", "SOCIOLOGIA", "FILOSOFIA"],
        "ENSINO RELIGIOSO": ["ENSINO RELIGIOSO"]
      };

      Object.entries(KNOWLEDGE_AREAS).forEach(([area, subjectNames]) => {
        const areaSubjects = subjects.filter(s => subjectNames.includes(s.name));
        if (areaSubjects.length > 0) {
          // Add Area Header Row
          tableData.push([{ content: area, colSpan: 5, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [71, 85, 105] } }]);
          
          areaSubjects.forEach(sub => {
            const grades = student.grades[sub.id] || {};
            const m1 = calculateBimesterMedia(grades[1]);
            const m2 = calculateBimesterMedia(grades[2]);
            const m3 = calculateBimesterMedia(grades[3]);
            const m4 = calculateBimesterMedia(grades[4]);
            
            tableData.push([
              sub.name,
              m1 > 0 ? m1.toFixed(1) : '-',
              m2 > 0 ? m2.toFixed(1) : '-',
              m3 > 0 ? m3.toFixed(1) : '-',
              m4 > 0 ? m4.toFixed(1) : '-'
            ]);
          });
        }
      });

      // Other subjects
      const otherSubjects = subjects.filter(s => !Object.values(KNOWLEDGE_AREAS).flat().includes(s.name));
      if (otherSubjects.length > 0) {
        tableData.push([{ content: "OUTRAS DISCIPLINAS", colSpan: 5, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [71, 85, 105] } }]);
        otherSubjects.forEach(sub => {
          const grades = student.grades[sub.id] || {};
          const m1 = calculateBimesterMedia(grades[1]);
          const m2 = calculateBimesterMedia(grades[2]);
          const m3 = calculateBimesterMedia(grades[3]);
          const m4 = calculateBimesterMedia(grades[4]);
          
          tableData.push([
            sub.name,
            m1 > 0 ? m1.toFixed(1) : '-',
            m2 > 0 ? m2.toFixed(1) : '-',
            m3 > 0 ? m3.toFixed(1) : '-',
            m4 > 0 ? m4.toFixed(1) : '-'
          ]);
        });
      }

      autoTable(doc, {
        startY: 65,
        head: [['Disciplina', '1ºB', '2ºB', '3ºB', '4ºB']],
        body: tableData,
        theme: 'grid',
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: [255, 255, 255],
          fontSize: 9,
          fontStyle: 'bold',
          halign: 'center'
        },
        columnStyles: {
          0: { cellWidth: 80, fontStyle: 'bold' },
          1: { halign: 'center' },
          2: { halign: 'center' },
          3: { halign: 'center' },
          4: { halign: 'center' }
        },
        styles: {
          fontSize: 8,
          cellPadding: 3
        }
      });

      // Occurrences Section
      let currentY = (doc as any).lastAutoTable.finalY + 15;
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      
      const bimesterName = selectedBimester > 0 
        ? BIMESTERS.find(b => b.id === selectedBimester)?.name 
        : "GERAL";
      
      doc.text(`OCORRÊNCIAS REGISTRADAS - ${bimesterName}`, 20, currentY);
      
      doc.setDrawColor(226, 232, 240);
      doc.line(20, currentY + 2, pageWidth - 20, currentY + 2);
      
      currentY += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      
      const filteredOccurrences = selectedBimester > 0
        ? (student.occurrences || []).filter(occ => occ.bimesterId === selectedBimester)
        : (student.occurrences || []);

      if (filteredOccurrences.length > 0) {
        filteredOccurrences.forEach(occ => {
          const bimLabel = selectedBimester === 0 ? `[${BIMESTERS.find(b => b.id === occ.bimesterId)?.name || '?'}] ` : '';
          const text = `${bimLabel}[${occ.date}] [Prof: ${occ.professor}] Ocorrência: ${occ.description}`;
          const splitText = doc.splitTextToSize(text, pageWidth - 40);
          
          if (currentY + (splitText.length * 4) > 260) {
            doc.addPage();
            currentY = 20;
          }
          
          doc.text(splitText, 20, currentY);
          currentY += (splitText.length * 5);
        });
      } else {
        doc.setTextColor(150, 150, 150);
        doc.text("Nenhuma ocorrência registrada para este período.", 20, currentY);
        currentY += 10;
      }

      // Footer / Signatures
      const finalY = 270;
      
      doc.setDrawColor(200, 200, 200);
      doc.line(60, finalY, 150, finalY);
      
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text("Assinatura do Tutor(a) / Responsável", pageWidth / 2, finalY + 5, { align: 'center' });
      
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, pageWidth / 2, 285, { align: 'center' });
    });

    doc.save(`Boletins_${selectedClass === 'all' ? 'Geral' : selectedClass}.pdf`);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">EMISSÃO DE BOLETINS</h1>
          <p className="text-gray-500 font-medium">Gere documentos oficiais de desempenho para impressão</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => generatePDF(selectedStudents.length > 0 ? selectedStudents : filteredStudents.map(s => s.id))}
            disabled={filteredStudents.length === 0}
            className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer size={18} />
            {selectedStudents.length > 0 ? `Baixar Selecionados (${selectedStudents.length})` : 'Baixar Todos Filtrados'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Configuration Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-6">
            <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
              <Settings className="text-indigo-600" size={20} />
              Configurações do Documento
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Nome da Escola</label>
                <div className="relative">
                  <School className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl focus:border-indigo-400 outline-none transition-all font-bold text-sm"
                    placeholder="Nome da Instituição"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Nome do Tutor(a)</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    value={tutorName}
                    onChange={(e) => setTutorName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl focus:border-indigo-400 outline-none transition-all font-bold text-sm"
                    placeholder="Ex: Prof. João Silva"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Bimestre de Referência (Ocorrências)</label>
                <select
                  value={selectedBimester}
                  onChange={(e) => setSelectedBimester(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl focus:border-indigo-400 outline-none transition-all font-bold text-sm"
                >
                  <option value={0}>Todos os Bimestres (Histórico)</option>
                  {BIMESTERS.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
            <h4 className="text-indigo-900 font-black text-sm mb-2 uppercase tracking-tight">Dica de Impressão</h4>
            <p className="text-indigo-700 text-xs leading-relaxed">
              Os boletins foram configurados para ocupar exatamente <strong>uma lauda (A4)</strong> por estudante, garantindo economia de papel e organização no arquivamento.
            </p>
          </div>
        </div>

        {/* Selection Panel */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[600px]">
          <div className="p-6 border-b border-gray-50 bg-gray-50/30 space-y-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Buscar estudante..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-indigo-400 outline-none transition-all font-bold text-sm"
                />
              </div>
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedStudents([]);
                }}
                className="px-4 py-3 bg-white border-2 border-gray-100 rounded-xl focus:border-indigo-400 outline-none transition-all font-bold text-sm min-w-[150px]"
              >
                <option value="all">Todas as Turmas</option>
                {SCHOOL_CLASSES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={toggleAll}
                className="text-xs font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 hover:text-indigo-700 transition-colors"
              >
                {selectedStudents.length === filteredStudents.length ? (
                  <><CheckCircle2 size={16} /> Desmarcar Todos</>
                ) : (
                  <><Circle size={16} /> Selecionar Todos Filtrados</>
                )}
              </button>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                {selectedStudents.length} de {filteredStudents.length} selecionados
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {filteredStudents.map(student => (
                <button
                  key={student.id}
                  onClick={() => toggleStudent(student.id)}
                  className={cn(
                    "flex items-center justify-between p-4 rounded-2xl border-2 transition-all text-left group",
                    selectedStudents.includes(student.id)
                      ? "bg-indigo-50 border-indigo-200"
                      : "bg-white border-gray-50 hover:border-gray-200"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                      selectedStudents.includes(student.id) ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"
                    )}>
                      <User size={20} />
                    </div>
                    <div>
                      <p className="font-black text-sm text-gray-900 uppercase tracking-tight">{student.name}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{student.class}</p>
                    </div>
                  </div>
                  {selectedStudents.includes(student.id) ? (
                    <CheckCircle2 className="text-indigo-600" size={20} />
                  ) : (
                    <Circle className="text-gray-200 group-hover:text-gray-300" size={20} />
                  )}
                </button>
              ))}
              {filteredStudents.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <Printer className="mx-auto text-gray-200 mb-4" size={48} />
                  <p className="text-gray-400 font-bold">Nenhum estudante encontrado</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
