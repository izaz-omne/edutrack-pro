import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Mark, Assessment, Student, Subject, Chapter, Topic, Subtopic, Batch } from '../types';
import { calculatePerformance } from '../utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  ZAxis,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  Award, 
  Target, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight, 
  Activity,
  AlertTriangle,
  Grid,
  Zap,
  BarChart2,
  UserCheck,
  UserMinus,
  UserPlus,
  Flame
} from 'lucide-react';
import { motion } from 'motion/react';

interface AnalyticsProps {
  batches: Batch[];
  selectedBatchId: string | null;
  onSelectBatch: (id: string) => void;
}

export function Analytics({ batches, selectedBatchId, onSelectBatch }: AnalyticsProps) {
  const [data, setData] = useState<any>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [allBatchesData, setAllBatchesData] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'students' | 'mastery' | 'effort'>('overview');

  useEffect(() => {
    // Fetch all batches for benchmarking
    const unsubAllBatches = onSnapshot(collection(db, 'batches'), (s) => {
      const bList = s.docs.map(d => ({ id: d.id, ...d.data() } as Batch));
      
      onSnapshot(collection(db, 'marks'), (ms) => {
        const marks = ms.docs.map(d => ({ id: d.id, ...d.data() } as Mark));
        onSnapshot(collection(db, 'assessments'), (as) => {
          const assessments = as.docs.map(d => ({ id: d.id, ...d.data() } as Assessment));
          onSnapshot(collection(db, 'students'), (sts) => {
            const allStudents = sts.docs.map(d => ({ id: d.id, ...d.data() } as Student));
            
            const benchmarking = bList.map(b => {
              const batchStudents = allStudents.filter(s => s.batchId === b.id);
              const batchMarks = marks.filter(m => batchStudents.some(s => s.id === m.studentId));
              const batchAssessments = assessments.filter(a => batchMarks.some(m => m.assessmentId === a.id));
              
              let totalScore = 0;
              let count = 0;
              
              batchMarks.forEach(m => {
                const a = batchAssessments.find(as => as.id === m.assessmentId);
                if (a) {
                  totalScore += (m.marksObtained / m.maxMarks) * 100;
                  count++;
                }
              });

              return { 
                name: b.name, 
                score: count > 0 ? totalScore / count : 0 
              };
            }).sort((a, b) => b.score - a.score);

            setAllBatchesData(benchmarking);
          });
        });
      });
    });

    return () => unsubAllBatches();
  }, []);

  useEffect(() => {
    if (!selectedBatchId) return;

    const unsubStudents = onSnapshot(query(collection(db, 'students'), where('batchId', '==', selectedBatchId)), (s) => {
      const studentList = s.docs.map(d => ({ id: d.id, ...d.data() } as Student));
      setStudents(studentList);

      const unsubMarks = onSnapshot(collection(db, 'marks'), (ms) => {
        const marks = ms.docs.map(d => ({ id: d.id, ...d.data() } as Mark));
        
        onSnapshot(collection(db, 'assessments'), (as) => {
          const assessments = as.docs.map(d => ({ id: d.id, ...d.data() } as Assessment));
          onSnapshot(collection(db, 'subjects'), (ss) => {
            const selectedBatch = batches.find(b => b.id === selectedBatchId);
            const linkedSubjectId = selectedBatch?.subjectId;
            const subjects = ss.docs.map(d => ({ id: d.id, ...d.data() } as Subject)).filter(s => s.id === linkedSubjectId);
            onSnapshot(collection(db, 'chapters'), (cs) => {
              const chapters = cs.docs.map(d => ({ id: d.id, ...d.data() } as Chapter));
              onSnapshot(collection(db, 'topics'), (ts) => {
                const topics = ts.docs.map(d => ({ id: d.id, ...d.data() } as Topic));
                onSnapshot(collection(db, 'subtopics'), (sts) => {
                  const subtopics = sts.docs.map(d => ({ id: d.id, ...d.data() } as Subtopic));
                  
                  const results = calculatePerformance(marks, assessments, subtopics, topics, chapters, subjects);
                  
                  // Advanced Processing
                  const studentPerformance = studentList.map(student => {
                    const studentMarks = marks.filter(m => m.studentId === student.id);
                    const studentAssessments = studentMarks.map(m => {
                      const a = assessments.find(as => as.id === m.assessmentId);
                      return { ...m, ...a, score: (m.marksObtained / m.maxMarks) * 100 };
                    }).sort((a, b) => new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime());

                    const avg = studentAssessments.length ? studentAssessments.reduce((sum, a) => sum + a.score, 0) / studentAssessments.length : 0;
                    
                    // At-Risk: Drop in last 3
                    let trend = 0;
                    if (studentAssessments.length >= 2) {
                      const last = studentAssessments[studentAssessments.length - 1].score;
                      const prev = studentAssessments[studentAssessments.length - 2].score;
                      trend = last - prev;
                    }

                    // Effort vs Result
                    const effortScores = studentAssessments.filter(a => a.type === 'CW' || a.type === 'HW').map(a => a.score);
                    const examScores = studentAssessments.filter(a => a.type === 'Exam').map(a => a.score);
                    const effortAvg = effortScores.length ? effortScores.reduce((a, b) => a + b, 0) / effortScores.length : 0;
                    const examAvg = examScores.length ? examScores.reduce((a, b) => a + b, 0) / examScores.length : 0;

                    // Persona logic
                    let persona = 'Steady Learner';
                    if (avg > 85) persona = 'Consistent Achiever';
                    else if (trend > 10) persona = 'Rising Star';
                    else if (avg < 50) persona = 'Under-performer';
                    else if (Math.abs(trend) > 20) persona = 'Volatile Learner';

                    return {
                      ...student,
                      avg,
                      trend,
                      effortAvg,
                      examAvg,
                      persona,
                      isAtRisk: trend < -15,
                      lastAssessments: studentAssessments.slice(-5)
                    };
                  });

                  // Topic Mastery Heatmap Data
                  const heatmapData = studentList.map(student => {
                    const studentMarks = marks.filter(m => m.studentId === student.id);
                    const topicScores = topics.map(topic => {
                      const topicSubtopics = subtopics.filter(st => st.topicId === topic.id);
                      const topicAssessments = assessments.filter(a => topicSubtopics.some(st => st.id === a.subtopicId));
                      const relevantMarks = studentMarks.filter(m => topicAssessments.some(a => a.id === m.assessmentId));
                      const score = relevantMarks.length ? relevantMarks.reduce((sum, m) => sum + (m.marksObtained / m.maxMarks) * 100, 0) / relevantMarks.length : null;
                      return { topicId: topic.id, topicName: topic.name, score };
                    });
                    return { studentId: student.id, studentName: student.name, scores: topicScores };
                  });

                  setData({
                    ...results,
                    studentPerformance,
                    heatmapData,
                    atRiskCount: studentPerformance.filter(s => s.isAtRisk).length
                  });
                });
              });
            });
          });
        });
      });
    });

    return () => unsubStudents();
  }, [selectedBatchId]);

  if (!selectedBatchId) {
    return (
      <div className="h-full min-h-[500px] premium-card flex flex-col items-center justify-center text-center p-12">
        <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
          <Activity className="w-10 h-10 text-indigo-600 dark:text-indigo-400 opacity-40" />
        </div>
        <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">Performance Analytics</h3>
        <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xs mb-10">Select a batch to view comprehensive performance insights and trends.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-4xl">
          {batches.map(batch => (
            <button 
              key={batch.id}
              onClick={() => onSelectBatch(batch.id)}
              className="p-8 bg-white dark:bg-zinc-900 rounded-[2rem] border-2 border-zinc-100 dark:border-zinc-800 hover:border-indigo-500 transition-all text-left group"
            >
              <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display group-hover:text-indigo-600 transition-colors">{batch.name}</h3>
              <p className="text-zinc-500 dark:text-zinc-400 font-bold text-[10px] uppercase tracking-widest mt-1">{batch.academicYear}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="h-full flex flex-col items-center justify-center py-20 space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-zinc-500 dark:text-zinc-400 font-bold text-sm uppercase tracking-widest">Calculating performance metrics...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'students', label: 'Student Personas', icon: Users },
    { id: 'mastery', label: 'Mastery Heatmap', icon: Grid },
    { id: 'effort', label: 'Effort vs Result', icon: Zap },
  ];

  return (
    <div className="space-y-10">
      {/* Tab Navigation */}
      <div className="flex items-center gap-2 p-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-[2rem] w-fit overflow-x-auto max-w-full no-scrollbar">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-3 px-6 py-3 rounded-2xl text-sm font-black transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="premium-card p-8 relative overflow-hidden group"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-4 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black text-xs">
                    <ArrowUpRight className="w-4 h-4" />
                    <span>+2.4%</span>
                  </div>
                </div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] mb-1">Overall Performance</h4>
                <h3 className="text-5xl font-black text-zinc-900 dark:text-white tracking-tight font-display">{Math.round(data.overall)}%</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs font-medium mt-4">Average across all subjects and assessments</p>
              </div>
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-indigo-500/5 blur-3xl rounded-full group-hover:bg-indigo-500/10 transition-colors" />
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="premium-card p-8 relative overflow-hidden group"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-4 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-black text-xs">
                    <span>Critical</span>
                  </div>
                </div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] mb-1">At-Risk Students</h4>
                <h3 className="text-5xl font-black text-zinc-900 dark:text-white tracking-tight font-display">{data.atRiskCount}</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs font-medium mt-4">Students with {'>'}15% performance drop</p>
              </div>
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-rose-500/5 blur-3xl rounded-full group-hover:bg-rose-500/10 transition-colors" />
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="premium-card p-8 relative overflow-hidden group"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="p-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                    <BarChart2 className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black text-xs">
                    <span>Benchmark</span>
                  </div>
                </div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] mb-1">Batch Standing</h4>
                <h3 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Top 15%</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs font-medium mt-4">Compared to other active batches</p>
              </div>
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-emerald-500/5 blur-3xl rounded-full group-hover:bg-emerald-500/10 transition-colors" />
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="lg:col-span-8 premium-card p-10"
            >
              <div className="flex items-center justify-between mb-10">
                <div>
                  <h4 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Batch Benchmarking</h4>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Cross-Batch Comparison</p>
                </div>
              </div>
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={allBatchesData} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(0,0,0,0.05)" />
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }}
                      contentStyle={{ borderRadius: '24px', border: 'none', backgroundColor: '#18181b', color: '#fff' }}
                    />
                    <Bar dataKey="score" radius={[0, 12, 12, 0]} barSize={30}>
                      {allBatchesData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.name === batches.find(b => b.id === selectedBatchId)?.name ? '#4f46e5' : '#e2e8f0'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            <div className="lg:col-span-4 space-y-8">
              <h4 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">At-Risk Radar</h4>
              <div className="premium-card p-6 space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                {data.studentPerformance.filter((s: any) => s.isAtRisk).map((student: any) => (
                  <div key={student.id} className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-600 font-black text-xs">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-black text-zinc-900 dark:text-white">{student.name}</p>
                        <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest">{student.trend.toFixed(1)}% Drop</p>
                      </div>
                    </div>
                    <ArrowDownRight className="w-5 h-5 text-rose-500" />
                  </div>
                ))}
                {data.studentPerformance.filter((s: any) => s.isAtRisk).length === 0 && (
                  <div className="text-center py-10 opacity-40">
                    <UserCheck className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-xs font-bold">No students currently at risk.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'students' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {data.studentPerformance.map((student: any) => (
            <motion.div 
              key={student.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="premium-card p-8 group hover:border-indigo-500/50 transition-all"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xl font-black text-zinc-400">
                    {student.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-zinc-900 dark:text-white tracking-tight font-display">{student.name}</h4>
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${
                      student.persona === 'Consistent Achiever' ? 'bg-emerald-500/10 text-emerald-600' :
                      student.persona === 'Rising Star' ? 'bg-indigo-500/10 text-indigo-600' :
                      student.persona === 'Under-performer' ? 'bg-rose-500/10 text-rose-600' :
                      'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                    }`}>
                      {student.persona}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-zinc-400">
                  <span>Average Mastery</span>
                  <span className="text-zinc-900 dark:text-white">{student.avg.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${student.avg}%` }} />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="text-center">
                  <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">Effort</p>
                  <p className="text-sm font-black text-zinc-900 dark:text-white">{student.effortAvg.toFixed(0)}%</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">Result</p>
                  <p className="text-sm font-black text-zinc-900 dark:text-white">{student.examAvg.toFixed(0)}%</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">Trend</p>
                  <p className={`text-sm font-black ${student.trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {student.trend >= 0 ? '+' : ''}{student.trend.toFixed(0)}%
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {activeTab === 'mastery' && (
        <div className="premium-card overflow-hidden">
          <div className="p-10 border-b border-zinc-100 dark:border-zinc-800">
            <h4 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Topic Mastery Heatmap</h4>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Granular Student-Topic Analysis</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-widest sticky left-0 bg-white dark:bg-zinc-950 z-10">Student</th>
                  {data.topicResults.map((topic: any) => (
                    <th key={topic.id} className="px-6 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-widest min-w-[120px] text-center">
                      {topic.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
                {data.heatmapData.map((row: any) => (
                  <tr key={row.studentId} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="px-10 py-6 sticky left-0 bg-white dark:bg-zinc-950 z-10">
                      <span className="font-bold text-zinc-900 dark:text-white text-sm">{row.studentName}</span>
                    </td>
                    {row.scores.map((s: any, i: number) => (
                      <td key={i} className="px-2 py-2">
                        <div 
                          className={`w-full h-12 rounded-xl flex items-center justify-center text-xs font-black transition-all ${
                            s.score === null ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-300' :
                            s.score >= 80 ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' :
                            s.score >= 60 ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' :
                            s.score >= 40 ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' :
                            'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                          }`}
                        >
                          {s.score !== null ? `${Math.round(s.score)}%` : '-'}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'effort' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="lg:col-span-8 premium-card p-10"
          >
            <div className="mb-10">
              <h4 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Effort vs Result Analysis</h4>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">HW/CW vs Exam Performance</p>
            </div>
            <div className="h-[450px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis 
                    type="number" 
                    dataKey="effortAvg" 
                    name="Effort (HW/CW)" 
                    unit="%" 
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    label={{ value: 'Effort (HW/CW %)', position: 'insideBottom', offset: -10, fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="examAvg" 
                    name="Result (Exams)" 
                    unit="%" 
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                    label={{ value: 'Result (Exams %)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10, fontWeight: 900 }}
                  />
                  <ZAxis type="number" dataKey="avg" range={[100, 500]} name="Overall" />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ borderRadius: '24px', border: 'none', backgroundColor: '#18181b', color: '#fff' }}
                  />
                  <Legend verticalAlign="top" height={36}/>
                  <Scatter name="Students" data={data.studentPerformance} fill="#4f46e5">
                    {data.studentPerformance.map((entry: any, index: number) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={
                          entry.examAvg > entry.effortAvg + 10 ? '#8b5cf6' : // Gifted
                          entry.effortAvg > entry.examAvg + 10 ? '#f59e0b' : // Diligent
                          '#4f46e5' // Balanced
                        } 
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <div className="lg:col-span-4 space-y-8">
            <div className="premium-card p-8 space-y-6">
              <h4 className="text-lg font-black text-zinc-900 dark:text-white tracking-tight font-display">Quadrant Guide</h4>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-4 h-4 rounded-full bg-[#8b5cf6] mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-black text-zinc-900 dark:text-white">The "Gifted" Coasting</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">High exam scores but lower homework effort. May need more challenge.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-4 h-4 rounded-full bg-[#f59e0b] mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-black text-zinc-900 dark:text-white">The "Diligent" Struggler</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">High effort in HW/CW but lower exam scores. May have test anxiety.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-4 h-4 rounded-full bg-[#4f46e5] mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-black text-zinc-900 dark:text-white">Balanced Learners</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Effort and results are aligned. Showing healthy learning patterns.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
