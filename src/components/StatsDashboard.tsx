import React, { useState, useMemo } from 'react';
import { Users, AlertCircle, GraduationCap, Search, Target, BookOpen, Download, X, TrendingUp, BarChart as BarChartIcon } from 'lucide-react';
import { Student, Subject, KNOWLEDGE_AREAS, cn, BIMESTERS, SystemSettings } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar,
  Cell
} from 'recharts';

interface StatsDashboardProps {
  students: Student[];
  subjects: Subject[];
  calculateGlobalMedia: (s: Student, subId: string) => number;
  calculateBimesterMedia: (g: any) => number;
  settings: SystemSettings;
}

export const StatsDashboard = ({ students, subjects, calculateGlobalMedia, calculateBimesterMedia, settings }: StatsDashboardProps) => {
  const [search, setSearch] = useState('');
  const [searchStudent, setSearchStudent] = useState('');
  const [searchClass, setSearchClass] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | 'all'>('all');
  const [view, setView] = useState<'stats' | 'overview'>('stats');
  const [bimesterFilter, setBimesterFilter] = useState<'all' | number>('all');
  const [selectedCategory, setSelectedCategory] = useState<{
    title: string;
    students: Student[];
    color: string;
  } | null>(null);

  const totalStudents = students.length;
  
  const stats = useMemo(() => {
    const getMediaVal = (student: Student, subjectId: string) => {
      if (bimesterFilter === 'all') {
        return calculateGlobalMedia(student, subjectId);
      } else {
        const grade = student.grades[subjectId]?.[bimesterFilter as number];
        return grade ? calculateBimesterMedia(grade) : 0;
      }
    };

    const approved = students.filter(s => {
      const validMedias = subjects.map(sub => getMediaVal(s, sub.id)).filter(m => m > 0);
      const avg = validMedias.length > 0 ? validMedias.reduce((a, b) => a + b, 0) / validMedias.length : 0;
      return avg >= settings.globalPassingGrade;
    });

    const criticalRange = students.filter(s => {
      return subjects.some(sub => {
        const media = getMediaVal(s, sub.id);
        return media >= 5.0 && media <= 6.0;
      });
    });

    const highRisk = students.filter(s => {
      const medias = subjects.map(sub => getMediaVal(s, sub.id)).filter(m => m > 0);
      if (medias.length === 0) return false;
      
      const failingCount = medias.filter(m => m < settings.globalPassingGrade).length;
      const hasCriticalGrade = medias.some(m => m < 5.0);
      
      // Risco real: média abaixo de 5 em qualquer disciplina OU reprovado em 3 ou mais disciplinas
      return hasCriticalGrade || failingCount >= 3;
    });

    const midRange = students.filter(s => {
      const medias = subjects.map(sub => getMediaVal(s, sub.id)).filter(m => m > 0);
      return medias.length > 0 && medias.some(m => m >= settings.globalPassingGrade && m <= 8);
    });

    const highPerformers = students.filter(s => {
      const medias = subjects.map(sub => getMediaVal(s, sub.id)).filter(m => m > 0);
      return medias.length > 0 && medias.every(m => m >= 8);
    });

    const belowFive = students.filter(s => {
      return subjects.some(sub => {
        const media = getMediaVal(s, sub.id);
        return media < 5.0 && media > 0;
      });
    });

    return {
      approved,
      criticalRange,
      highRisk,
      midRange,
      highPerformers,
      belowFive,
      getMediaVal
    };
  }, [students, subjects, bimesterFilter, calculateGlobalMedia, calculateBimesterMedia, settings.globalPassingGrade]);

  const getPercentage = (count: number) => {
    if (totalStudents === 0) return '0%';
    return `${((count / totalStudents) * 100).toFixed(1)}%`;
  };

  // Bimester Stats Calculation
  const bimesterStats = useMemo(() => {
    return BIMESTERS.map(bim => {
      let totalGrades = 0;
      let gradesCount = 0;
      let approvedInBim = 0;
      let totalInBim = 0;

      students.forEach(student => {
        let studentBimGrades: number[] = [];
        subjects.forEach(sub => {
          const grade = student.grades[sub.id]?.[bim.id];
          if (grade) {
            const media = calculateBimesterMedia(grade);
            if (media > 0) {
              totalGrades += media;
              gradesCount++;
              studentBimGrades.push(media);
            }
          }
        });

        if (studentBimGrades.length > 0) {
          totalInBim++;
          const avg = studentBimGrades.reduce((a, b) => a + b, 0) / studentBimGrades.length;
          if (avg >= settings.globalPassingGrade) {
            approvedInBim++;
          }
        }
      });

      const avgGrade = gradesCount > 0 ? totalGrades / gradesCount : 0;
      const passingRate = totalInBim > 0 ? (approvedInBim / totalInBim) * 100 : 0;

      return {
        id: bim.id,
        name: bim.name,
        avgGrade,
        passingRate,
        approvedCount: approvedInBim,
        totalCount: totalInBim
      };
    });
  }, [students, subjects, calculateBimesterMedia, settings.globalPassingGrade]);

  const chartData = useMemo(() => {
    return bimesterStats.map(stat => ({
      name: stat.name,
      "Média": Number(stat.avgGrade.toFixed(2)),
      "Aprovação %": Number(stat.passingRate.toFixed(1))
    }));
  }, [bimesterStats]);

  const filteredSubjects = subjects.filter(sub => {
    const matchesSearch = sub.name.toLowerCase().includes(search.toLowerCase());
    if (selectedArea === 'all') return matchesSearch;
    const areaSubjects = KNOWLEDGE_AREAS[selectedArea as keyof typeof KNOWLEDGE_AREAS] || [];
    return matchesSearch && areaSubjects.includes(sub.name);
  });
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchStudent.toLowerCase()) &&
    s.class.toLowerCase().includes(searchClass.toLowerCase())
  );

  const getClassBreakdown = (studentList: Student[]) => {
    const breakdown: Record<string, number> = {};
    studentList.forEach(s => {
      breakdown[s.class] = (breakdown[s.class] || 0) + 1;
    });
    return Object.entries(breakdown)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([className, count]) => ({
        className,
        count,
        percentage: studentList.length > 0 ? ((count / studentList.length) * 100).toFixed(1) : '0'
      }));
  };

  const CardTooltip = ({ studentList, color }: { studentList: Student[], color: string }) => {
    const breakdown = getClassBreakdown(studentList);
    if (breakdown.length === 0) return null;

    return (
      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 z-[110] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none">
        <h4 className={`text-[10px] font-black text-${color}-600 uppercase tracking-widest mb-3 border-b border-gray-50 pb-2`}>Distribuição por Turma</h4>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
          {breakdown.map(item => (
            <div key={item.className} className="flex justify-between items-center text-[10px] font-bold">
              <span className="text-gray-600">{item.className}</span>
              <div className="flex items-center gap-2">
                <span className="text-gray-900">{item.count}</span>
                <span className="text-gray-400 font-medium">({item.percentage}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const exportGeneralReport = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Title
    const title = bimesterFilter === 'all' 
      ? "RELATÓRIO GERAL DE DESEMPENHO - ECIT DR. JOSÉ DUARTE FILHO"
      : `RELATÓRIO DE DESEMPENHO - ${bimesterFilter}º BIMESTRE - ECIT DR. JOSÉ DUARTE FILHO`;

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(title, pageWidth / 2, 15, { align: 'center' });
    
    // Section 1: Summary Stats
    doc.setFontSize(14);
    doc.text("1. RESUMO DOS INDICADORES", 14, 25);
    
    const summaryData = [
      ['Categoria', 'Quantidade', 'Percentual'],
      ['Total de Alunos', totalStudents.toString(), '100%'],
      ['Aprovados (Média 6+)', stats.approved.length.toString(), getPercentage(stats.approved.length)],
      ['Entre 5.0 e 6.0', stats.criticalRange.length.toString(), getPercentage(stats.criticalRange.length)],
      ['Abaixo de 5.0', stats.belowFive.length.toString(), getPercentage(stats.belowFive.length)],
      ['Risco Real de Reprovação', stats.highRisk.length.toString(), getPercentage(stats.highRisk.length)],
      ['Regulares (6.0 - 8.0)', stats.midRange.length.toString(), getPercentage(stats.midRange.length)],
      ['Alto Desempenho (8+)', stats.highPerformers.length.toString(), getPercentage(stats.highPerformers.length)]
    ];

    autoTable(doc, {
      startY: 30,
      head: [summaryData[0]],
      body: summaryData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      margin: { left: 14 }
    });

    // Section 2: Bimester Stats
    let currentY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("2. INDICADORES POR BIMESTRE", 14, currentY);
    
    const bimesterData = [
      ['Bimestre', 'Média Geral', 'Taxa de Aprovação', 'Aprovados/Total'],
      ...bimesterStats.map(s => [
        s.name,
        s.avgGrade.toFixed(2),
        `${s.passingRate.toFixed(1)}%`,
        `${s.approvedCount}/${s.totalCount}`
      ])
    ];

    autoTable(doc, {
      startY: currentY + 5,
      head: [bimesterData[0]],
      body: bimesterData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      margin: { left: 14 }
    });

    // Section 3: Knowledge Areas
    currentY = (doc as any).lastAutoTable.finalY + 15;
    if (currentY > 180) { doc.addPage(); currentY = 20; }
    doc.text("3. MÉDIAS POR ÁREA DE CONHECIMENTO", 14, currentY);

    const areaData: any[][] = [['Área', 'Média Geral']];
    Object.entries(KNOWLEDGE_AREAS).forEach(([area, areaSubjects]) => {
      const areaSubjectsInApp = subjects.filter(s => areaSubjects.includes(s.name));
      if (areaSubjectsInApp.length > 0) {
        const studentGrades = students.flatMap(s => areaSubjectsInApp.map(sub => calculateGlobalMedia(s, sub.id))).filter(m => m > 0);
        const avg = studentGrades.length > 0 ? studentGrades.reduce((a, b) => a + b, 0) / studentGrades.length : 0;
        areaData.push([area, avg.toFixed(2)]);
      }
    });

    autoTable(doc, {
      startY: currentY + 5,
      head: [areaData[0]],
      body: areaData.slice(1),
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129] },
      margin: { left: 14 }
    });

    // Section 4: Detailed Student Table
    doc.addPage();
    doc.setFontSize(14);
    doc.text("4. DESEMPENHO DETALHADO POR ESTUDANTE", 14, 15);
    
    const head = [['Estudante', 'Turma', ...subjects.map(s => s.name), 'Média Geral']];
    const body = students.map(s => {
      const medias = subjects.map(sub => calculateGlobalMedia(s, sub.id));
      const validMedias = medias.filter(m => m > 0);
      const overallAvg = validMedias.length > 0 
        ? (validMedias.reduce((a, b) => a + b, 0) / validMedias.length).toFixed(1)
        : '-';
      
      return [
        s.name,
        s.class,
        ...medias.map(m => m > 0 ? m.toFixed(1) : '-'),
        overallAvg
      ];
    });

    autoTable(doc, {
      startY: 25,
      head: head,
      body: body,
      theme: 'grid',
      styles: { fontSize: 6, cellPadding: 1 },
      headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    });

    doc.save(`Relatorio_Geral_Completo_SGE.pdf`);
  };

  const exportCategoryPDF = (category: { title: string, students: Student[], color: string }) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(category.title.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total de Estudantes: ${category.students.length}`, pageWidth / 2, 22, { align: 'center' });

    // Group by class
    const classes = [...new Set(category.students.map(s => s.class))].sort();
    
    let currentY = 30;

    classes.forEach(className => {
      const classStudents = category.students
        .filter(s => s.class === className)
        .sort((a, b) => a.name.localeCompare(b.name));

      autoTable(doc, {
        startY: currentY,
        head: [[{ content: `TURMA: ${className}`, colSpan: 2 }]],
        body: classStudents.map(s => {
          const validMedias = subjects.map(sub => stats.getMediaVal(s, sub.id)).filter(m => m > 0);
          const avg = validMedias.length > 0 ? validMedias.reduce((a, b) => a + b, 0) / validMedias.length : 0;
          return [s.name, avg > 0 ? avg.toFixed(1) : '-'];
        }),
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: 'auto' }, 1: { cellWidth: 30, halign: 'center' } },
        margin: { top: 30 },
        didDrawPage: (data) => {
          currentY = data.cursor?.y || 30;
        }
      });
      
      currentY = (doc as any).lastAutoTable.finalY + 10;
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
    });

    doc.save(`Lista_${category.title.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">DESEMPENHO</h1>
          <p className="text-gray-500">Análise estatística e visão geral dos estudantes</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-2xl">
            <button 
              onClick={() => setBimesterFilter('all')}
              className={cn(
                "px-4 py-2 rounded-xl font-bold text-xs transition-all",
                bimesterFilter === 'all' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              Geral
            </button>
            {BIMESTERS.map(bim => (
              <button 
                key={bim.id}
                onClick={() => setBimesterFilter(bim.id)}
                className={cn(
                  "px-4 py-2 rounded-xl font-bold text-xs transition-all",
                  bimesterFilter === bim.id ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                )}
              >
                {bim.id}º Bim
              </button>
            ))}
          </div>
          <button 
            onClick={exportGeneralReport}
            className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 text-sm"
          >
            <Download size={18} />
            Relatório Geral PDF
          </button>
          <div className="flex bg-gray-100 p-1 rounded-2xl">
            <button 
              onClick={() => setView('stats')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-bold text-sm transition-all",
                view === 'stats' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              Estatísticas
            </button>
            <button 
              onClick={() => setView('overview')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-bold text-sm transition-all",
                view === 'overview' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              Visão Geral
            </button>
          </div>
        </div>
      </div>
      
      {view === 'stats' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-10">
            <button 
              onClick={() => setSelectedCategory({ title: 'Todos os Alunos', students, color: 'indigo' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-indigo-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Users size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Total de Alunos</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1">{totalStudents}</h2>
                <span className="text-xs font-bold text-gray-400">100%</span>
              </div>
              <CardTooltip studentList={students} color="indigo" />
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Aprovados por Média', students: stats.approved, color: 'blue' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-blue-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <GraduationCap size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Aprovados (Média 6+)</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-blue-600">{stats.approved.length}</h2>
                <span className="text-xs font-bold text-blue-400">{getPercentage(stats.approved.length)}</span>
              </div>
              <CardTooltip studentList={stats.approved} color="blue" />
            </button>
            
            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos entre 5.0 e 6.0', students: stats.criticalRange, color: 'red' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-red-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertCircle size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Entre 5.0 e 6.0</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-red-600">{stats.criticalRange.length}</h2>
                <span className="text-xs font-bold text-red-400">{getPercentage(stats.criticalRange.length)}</span>
              </div>
              <CardTooltip studentList={stats.criticalRange} color="red" />
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos Abaixo de 5.0', students: stats.belowFive, color: 'rose' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-rose-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertCircle size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Abaixo de 5.0</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-rose-600">{stats.belowFive.length}</h2>
                <span className="text-xs font-bold text-rose-400">{getPercentage(stats.belowFive.length)}</span>
              </div>
              <CardTooltip studentList={stats.belowFive} color="rose" />
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Risco Real de Reprovação', students: stats.highRisk, color: 'orange' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-orange-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertCircle size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Risco Real de Reprovação</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-orange-600">{stats.highRisk.length}</h2>
                <span className="text-xs font-bold text-orange-400">{getPercentage(stats.highRisk.length)}</span>
              </div>
              <CardTooltip studentList={stats.highRisk} color="orange" />
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos Regulares', students: stats.midRange, color: 'amber' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-amber-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Target size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Regular ({settings.globalPassingGrade.toFixed(1)} - 8.0)</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-amber-600">{stats.midRange.length}</h2>
                <span className="text-xs font-bold text-amber-400">{getPercentage(stats.midRange.length)}</span>
              </div>
              <CardTooltip studentList={stats.midRange} color="amber" />
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos de Alto Desempenho (8+)', students: stats.highPerformers, color: 'emerald' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-emerald-200 transition-all hover:shadow-md group relative"
            >
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <GraduationCap size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Alto Desempenho (8+)</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-emerald-600">{stats.highPerformers.length}</h2>
                <span className="text-xs font-bold text-emerald-400">{getPercentage(stats.highPerformers.length)}</span>
              </div>
              <CardTooltip studentList={stats.highPerformers} color="emerald" />
            </button>
          </div>

          {/* Bimester Indicators */}
          <div className="mb-10">
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <BarChartIcon size={16} />
              Indicadores por Bimestre
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {bimesterStats.map((stat) => (
                <div key={stat.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 group hover:border-indigo-200 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      stat.avgGrade >= settings.globalPassingGrade ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                    )}>
                      <Target size={20} />
                    </div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-2 py-1 rounded-lg">
                      {stat.name}
                    </span>
                  </div>
                  <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Média do Bimestre</p>
                  <h2 className={cn(
                    "text-2xl font-black mt-1",
                    stat.avgGrade >= settings.globalPassingGrade ? "text-emerald-600" : "text-red-600"
                  )}>
                    {stat.avgGrade > 0 ? stat.avgGrade.toFixed(1) : '-'}
                  </h2>
                  <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">Taxa de Aprovação</p>
                      <p className="text-sm font-black text-gray-700">{stat.passingRate.toFixed(1)}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400 font-bold uppercase">Alunos</p>
                      <p className="text-sm font-black text-gray-700">{stat.approvedCount}/{stat.totalCount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Progress Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Evolução das Médias</h3>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Progresso Bimestral</p>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 'bold' }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 'bold' }}
                      domain={[0, 10]}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 'bold' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="Média" 
                      stroke="#4F46E5" 
                      strokeWidth={4} 
                      dot={{ r: 6, fill: '#4F46E5', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 8, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                  <BarChartIcon size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Taxa de Aprovação</h3>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Percentual por Bimestre</p>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 'bold' }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 'bold' }}
                      domain={[0, 100]}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 'bold' }}
                      cursor={{ fill: '#F8FAFC' }}
                    />
                    <Bar dataKey="Aprovação %" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry["Aprovação %"] >= 70 ? '#10B981' : '#F59E0B'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <h3 className="text-xl font-bold">Desempenho por Área e Disciplina</h3>
              <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm shadow-sm"
                >
                  <option value="all">Todas as Áreas</option>
                  {Object.keys(KNOWLEDGE_AREAS).map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Filtrar disciplinas..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
                  />
                </div>
              </div>
            </div>
            
            <div className="space-y-10">
              {Object.entries(KNOWLEDGE_AREAS).map(([area, areaSubjects]) => {
                const areaSubjectsInApp = filteredSubjects.filter(s => areaSubjects.includes(s.name));
                if (areaSubjectsInApp.length === 0) return null;

                return (
                  <div key={area} className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                      <BookOpen size={16} className="text-indigo-600" />
                      <h4 className="font-black text-gray-900 text-sm tracking-widest">{area}</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {areaSubjectsInApp.map(sub => {
                        const studentGrades = students.map(s => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                        const avg = studentGrades.length > 0 
                          ? studentGrades.reduce((acc, val) => acc + val, 0) / studentGrades.length 
                          : 0;
                        
                        return (
                          <div key={sub.id} className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                            <div className="flex justify-between text-xs font-bold mb-2">
                              <span className="text-gray-700">{sub.name}</span>
                              <span className={avg >= 6 ? "text-emerald-600" : "text-red-600"}>
                                Média: {avg.toFixed(1)}
                              </span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full transition-all duration-500",
                                  avg >= 8 ? "bg-emerald-500" : avg >= 6 ? "bg-indigo-500" : "bg-red-500"
                                )} 
                                style={{ width: `${avg * 10}%` }} 
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Pesquisar estudante..." 
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
              />
            </div>
            <div className="relative w-full md:w-48">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Turma..." 
                value={searchClass}
                onChange={(e) => setSearchClass(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 border-b sticky left-0 bg-gray-50 z-10">Estudante / Turma</th>
                  {subjects.map(sub => (
                    <th key={sub.id} className="px-4 py-4 border-b text-center min-w-[120px]">{sub.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map(student => (
                  <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 sticky left-0 bg-white z-10 border-r border-gray-50">
                      <div className="font-bold text-gray-900">{student.name}</div>
                      <div className="text-[10px] text-gray-400 font-black uppercase">{student.class}</div>
                    </td>
                    {subjects.map(sub => {
                      const media = stats.getMediaVal(student, sub.id);
                      return (
                        <td key={sub.id} className="px-4 py-4 text-center">
                          <span className={cn(
                            "font-bold",
                            media >= settings.globalPassingGrade ? "text-emerald-600" : media > 0 ? "text-red-600" : "text-gray-300"
                          )}>
                            {media > 0 ? media.toFixed(1) : '-'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Estudantes por Categoria */}
      {selectedCategory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-2xl shadow-2xl border border-gray-100 overflow-hidden relative max-h-[80vh] flex flex-col">
            <div className={`absolute top-0 left-0 w-full h-2 bg-${selectedCategory.color}-600`} />
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-black text-gray-900 leading-tight">
                  {selectedCategory.title}
                </h3>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em]">
                  {selectedCategory.students.length} Estudantes Encontrados
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => exportCategoryPDF(selectedCategory)}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 text-xs"
                >
                  <Download size={16} />
                  Baixar PDF
                </button>
                <button 
                  onClick={() => setSelectedCategory(null)}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedCategory.students.map(s => (
                  <div key={s.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center group/item relative">
                    <div className="relative">
                      <div className="font-bold text-gray-900 cursor-help peer">{s.name}</div>
                      <div className="text-[10px] text-gray-400 font-black uppercase">{s.class}</div>
                      
                      {/* Hover Performance Info */}
                      <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 z-[110] opacity-0 invisible peer-hover:opacity-100 peer-hover:visible transition-all pointer-events-none">
                        <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-3 border-b border-gray-50 pb-2">Desempenho Detalhado</h4>
                        <div className="space-y-3 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                          {Object.entries(KNOWLEDGE_AREAS).map(([area, areaSubjects]) => {
                            const studentAreaGrades = subjects
                              .filter(sub => areaSubjects.includes(sub.name))
                              .map(sub => ({ name: sub.name, media: calculateGlobalMedia(s, sub.id) }))
                              .filter(g => g.media > 0);
                            
                            if (studentAreaGrades.length === 0) return null;

                            return (
                              <div key={area} className="space-y-1">
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">{area}</p>
                                {studentAreaGrades.map(g => (
                                  <div key={g.name} className="flex justify-between items-center text-[10px] font-bold">
                                    <span className="text-gray-600 truncate mr-2">{g.name}</span>
                                    <span className={g.media >= settings.globalPassingGrade ? "text-emerald-600" : "text-red-600"}>
                                      {g.media.toFixed(1)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-black text-gray-400 uppercase">Média Geral</span>
                      <span className={cn(
                        "font-black",
                        (() => {
                          const validMedias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                          const avg = validMedias.length > 0 ? validMedias.reduce((a, b) => a + b, 0) / validMedias.length : 0;
                          return avg >= settings.globalPassingGrade ? "text-emerald-600" : avg > 0 ? "text-red-600" : "text-gray-300";
                        })()
                      )}>
                        {(() => {
                          const validMedias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                          return validMedias.length > 0 ? (validMedias.reduce((a, b) => a + b, 0) / validMedias.length).toFixed(1) : '-';
                        })()}
                      </span>
                    </div>
                  </div>
                ))}
                {selectedCategory.students.length === 0 && (
                  <div className="col-span-full py-10 text-center text-gray-400 font-bold">
                    Nenhum estudante nesta categoria.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
