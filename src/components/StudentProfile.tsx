import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { Student, Batch, Mark, Assessment, Subtopic, Topic, Chapter, Subject } from '../types';
import { motion } from 'motion/react';
import { 
  ArrowLeft, 
  TrendingUp, 
  Award, 
  BookOpen, 
  Calendar, 
  Target, 
  ChevronRight,
  Zap,
  Activity,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';

interface StudentProfileProps {
  student: Student;
  batch: Batch;
  onBack: () => void;
}

export function StudentProfile({ student, batch, onBack }: StudentProfileProps) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [assessments, setAssessments] = useState<Record<string, Assessment>>({});
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudentData = async () => {
      setLoading(true);
      try {
        // Fetch all marks for this student
        const marksQ = query(collection(db, 'marks'), where('studentId', '==', student.id));
        const marksUnsubscribe = onSnapshot(marksQ, async (snapshot) => {
          const marksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mark));
          setMarks(marksData);

          // Fetch associated assessments
          const assessmentIds = Array.from(new Set(marksData.map(m => m.assessmentId)));
          if (assessmentIds.length > 0) {
            const assessmentsData: Record<string, Assessment> = {};
            for (let i = 0; i < assessmentIds.length; i += 10) {
              const chunk = assessmentIds.slice(i, i + 10);
              const aQ = query(collection(db, 'assessments'), where('__name__', 'in', chunk));
              const aSnapshot = await getDocs(aQ);
              aSnapshot.docs.forEach(doc => {
                assessmentsData[doc.id] = { id: doc.id, ...doc.data() } as Assessment;
              });
            }
            setAssessments(assessmentsData);
          }

          // Fetch topics and subtopics for mastery analysis
          const topicsSnapshot = await getDocs(collection(db, 'topics'));
          const subtopicsSnapshot = await getDocs(collection(db, 'subtopics'));
          setTopics(topicsSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Topic)));
          setSubtopics(subtopicsSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Subtopic)));

          setLoading(false);
        });

        return () => marksUnsubscribe();
      } catch (error) {
        console.error('Error fetching student profile data:', error);
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [student.id]);

  const performanceData = marks
    .map(m => {
      const assessment = assessments[m.assessmentId];
      return {
        date: assessment?.date || 'N/A',
        score: (m.marksObtained / m.maxMarks) * 100,
        type: assessment?.type || 'N/A',
        timestamp: new Date(assessment?.date || 0).getTime()
      };
    })
    .sort((a, b) => a.timestamp - b.timestamp);

  const avgScore = marks.length > 0 
    ? (marks.reduce((acc, m) => acc + (m.marksObtained / m.maxMarks), 0) / marks.length) * 100 
    : 0;

  // Advanced Metrics
  const effortScores = performanceData.filter(a => a.type === 'CW' || a.type === 'HW').map(a => a.score);
  const examScores = performanceData.filter(a => a.type === 'Exam').map(a => a.score);
  const effortAvg = effortScores.length ? effortScores.reduce((a, b) => a + b, 0) / effortScores.length : 0;
  const examAvg = examScores.length ? examScores.reduce((a, b) => a + b, 0) / examScores.length : 0;

  let trend = 0;
  if (performanceData.length >= 2) {
    trend = performanceData[performanceData.length - 1].score - performanceData[performanceData.length - 2].score;
  }

  let persona = 'Steady Learner';
  let personaColor = 'zinc';
  if (avgScore > 85) { persona = 'Consistent Achiever'; personaColor = 'emerald'; }
  else if (trend > 10) { persona = 'Rising Star'; personaColor = 'indigo'; }
  else if (avgScore < 50) { persona = 'Under-performer'; personaColor = 'rose'; }
  else if (Math.abs(trend) > 20) { persona = 'Volatile Learner'; personaColor = 'amber'; }

  const topicMastery = topics.map(topic => {
    const topicSubtopics = subtopics.filter(st => st.topicId === topic.id);
    const relevantMarks = marks.filter(m => {
      const a = assessments[m.assessmentId];
      return a && topicSubtopics.some(st => st.id === a.subtopicId);
    });
    const score = relevantMarks.length ? relevantMarks.reduce((sum, m) => sum + (m.marksObtained / m.maxMarks) * 100, 0) / relevantMarks.length : null;
    return { name: topic.name, score };
  }).filter(t => t.score !== null);

  const stats = [
    { label: 'Overall Average', value: `${avgScore.toFixed(1)}%`, icon: TrendingUp, color: 'indigo' },
    { label: 'Effort Level', value: `${effortAvg.toFixed(0)}%`, icon: Zap, color: 'amber' },
    { label: 'Exam Result', value: `${examAvg.toFixed(0)}%`, icon: Target, color: 'emerald' },
  ];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center py-20">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight font-display">{student.name}</h2>
              <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg ${
                personaColor === 'emerald' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                personaColor === 'indigo' ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' :
                personaColor === 'rose' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                personaColor === 'amber' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400'
              }`}>
                {persona}
              </span>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">Roll: {student.rollNumber} • {batch.name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${trend >= 0 ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-600' : 'bg-rose-500/5 border-rose-500/10 text-rose-600'}`}>
            {trend >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
            <span className="text-sm font-black">{Math.abs(trend).toFixed(1)}% {trend >= 0 ? 'Improvement' : 'Decline'}</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="premium-card p-8"
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${
              stat.color === 'indigo' ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' :
              stat.color === 'amber' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
              stat.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
              'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400'
            }`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 text-[10px] font-black uppercase tracking-widest">{stat.label}</p>
            <h3 className="text-3xl font-black text-zinc-900 dark:text-white mt-2 font-display tracking-tight">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Performance Chart */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Performance Journey</h3>
            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-600" />
                <span>Mastery Level</span>
              </div>
            </div>
          </div>
          <div className="premium-card p-8 h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.05} vertical={false} />
                <XAxis 
                  dataKey="date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'currentColor', fontSize: 10, fontWeight: 700, opacity: 0.5 }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'currentColor', fontSize: 10, fontWeight: 700, opacity: 0.5 }}
                  domain={[0, 100]}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: 'none', 
                    borderRadius: '24px',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: '700',
                  }}
                  itemStyle={{ color: '#818cf8' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#4f46e5" 
                  strokeWidth={4}
                  dot={{ r: 6, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 8, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Topic Mastery */}
          <div className="space-y-6 mt-12">
            <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Topic Mastery Breakdown</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topicMastery.map((topic, i) => (
                <div key={i} className="premium-card p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-zinc-900 dark:text-white">{topic.name}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="w-32 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            (topic.score || 0) >= 80 ? 'bg-emerald-500' : 
                            (topic.score || 0) >= 50 ? 'bg-indigo-500' : 'bg-rose-500'
                          }`} 
                          style={{ width: `${topic.score}%` }} 
                        />
                      </div>
                      <span className="text-[10px] font-black text-zinc-400">{Math.round(topic.score || 0)}%</span>
                    </div>
                  </div>
                  <div className={`p-3 rounded-xl ${
                    (topic.score || 0) >= 80 ? 'bg-emerald-500/10 text-emerald-600' : 
                    (topic.score || 0) >= 50 ? 'bg-indigo-500/10 text-indigo-600' : 'bg-rose-500/10 text-rose-600'
                  }`}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Analysis */}
        <div className="lg:col-span-4 space-y-10">
          {/* Effort vs Result Scatter */}
          <div className="space-y-6">
            <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Effort vs Result</h3>
            <div className="premium-card p-6 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis type="number" dataKey="effortAvg" name="Effort" domain={[0, 100]} hide />
                  <YAxis type="number" dataKey="examAvg" name="Result" domain={[0, 100]} hide />
                  <ZAxis type="number" range={[400, 401]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter 
                    name="Student" 
                    data={[{ effortAvg, examAvg }]} 
                    fill="#4f46e5"
                  />
                </ScatterChart>
              </ResponsiveContainer>
              <div className="mt-4 text-center">
                <p className="text-xs font-bold text-zinc-500">
                  {examAvg > effortAvg + 10 ? 'High efficiency: Achieving more with less effort.' :
                   effortAvg > examAvg + 10 ? 'High effort: Working hard but results are lagging.' :
                   'Balanced: Effort and results are well-aligned.'}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Assessments */}
          <div className="space-y-6">
            <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Recent Results</h3>
            <div className="premium-card p-6 space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar">
              {marks.slice().reverse().map((mark) => {
                const assessment = assessments[mark.assessmentId];
                const percentage = (mark.marksObtained / mark.maxMarks) * 100;
                return (
                  <div key={mark.id} className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between group hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        percentage >= 80 ? 'bg-emerald-500/10 text-emerald-600' : 
                        percentage >= 50 ? 'bg-amber-500/10 text-amber-600' : 'bg-rose-500/10 text-rose-600'
                      }`}>
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-zinc-900 dark:text-white">{assessment?.type || 'Assessment'}</p>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{assessment?.date || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-zinc-900 dark:text-white">{mark.marksObtained}/{mark.maxMarks}</p>
                      <p className={`text-[10px] font-bold ${
                        percentage >= 80 ? 'text-emerald-600' : 
                        percentage >= 50 ? 'text-amber-600' : 'text-rose-600'
                      }`}>{percentage.toFixed(0)}%</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

