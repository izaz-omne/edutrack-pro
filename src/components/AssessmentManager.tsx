import { useState, useEffect, FormEvent } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, setDoc, doc } from 'firebase/firestore';
import { Assessment, Student, Mark, Subtopic, AssessmentType, Batch, Subject, Chapter, Topic } from '../types';
import { Plus, ClipboardList, CheckCircle2, User, X, BookOpen, Layers, Target, Hash, Users, Calendar, ArrowRight, Search, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AssessmentManagerProps {
  batches: Batch[];
  selectedBatchId: string | null;
  onSelectBatch: (id: string) => void;
}

export function AssessmentManager({ batches, selectedBatchId, onSelectBatch }: AssessmentManagerProps) {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  
  const [isAddingAssessment, setIsAddingAssessment] = useState(false);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filter state
  const [filterSubjectId, setFilterSubjectId] = useState('');
  const [filterTopicId, setFilterTopicId] = useState('');
  const [filterSubtopicId, setFilterSubtopicId] = useState('');
  
  // Hierarchical selection state for new assessment
  const [creationState, setCreationState] = useState({
    subjectId: '',
    chapterId: '',
    topicId: '',
    subtopicId: '',
    type: 'CW' as AssessmentType,
    date: new Date().toISOString().split('T')[0],
    maxMarks: 10,
    description: ''
  });

  useEffect(() => {
    if (!selectedBatchId) return;

    const unsubStudents = onSnapshot(query(collection(db, 'students'), where('batchId', '==', selectedBatchId)), (s) => 
      setStudents(s.docs.map(d => ({ id: d.id, ...d.data() } as Student))));

    const selectedBatch = batches.find(b => b.id === selectedBatchId);
    const linkedSubjectId = selectedBatch?.subjectId;

    const unsubSubjects = onSnapshot(collection(db, 'subjects'), (s) => {
      const allSubjects = s.docs.map(d => ({ id: d.id, ...d.data() } as Subject));
      const filteredSubjects = allSubjects.filter(subj => subj.id === linkedSubjectId);
      setSubjects(filteredSubjects.sort((a, b) => a.weight - b.weight));
    });

    const unsubChapters = onSnapshot(collection(db, 'chapters'), (s) => 
      setChapters(s.docs.map(d => ({ id: d.id, ...d.data() } as Chapter)).sort((a, b) => a.weight - b.weight)));

    const unsubTopics = onSnapshot(collection(db, 'topics'), (s) => 
      setTopics(s.docs.map(d => ({ id: d.id, ...d.data() } as Topic)).sort((a, b) => a.weight - b.weight)));

    const unsubSubtopics = onSnapshot(collection(db, 'subtopics'), (s) => 
      setSubtopics(s.docs.map(d => ({ id: d.id, ...d.data() } as Subtopic)).sort((a, b) => a.weight - b.weight)));

    const unsubAssessments = onSnapshot(collection(db, 'assessments'), (s) => 
      setAssessments(s.docs.map(d => ({ id: d.id, ...d.data() } as Assessment))));

    const unsubMarks = onSnapshot(collection(db, 'marks'), (s) => 
      setMarks(s.docs.map(d => ({ id: d.id, ...d.data() } as Mark))));

    return () => { 
      unsubStudents(); unsubSubjects(); unsubChapters(); 
      unsubTopics(); unsubSubtopics(); unsubAssessments(); unsubMarks(); 
    };
  }, [selectedBatchId]);

  // Reset creation state when batch changes
  useEffect(() => {
    setCreationState({
      subjectId: '',
      chapterId: '',
      topicId: '',
      subtopicId: '',
      type: 'CW',
      date: new Date().toISOString().split('T')[0],
      maxMarks: 10,
      description: ''
    });
    setSelectedAssessmentId(null);
    setFilterSubjectId('');
    setFilterTopicId('');
    setFilterSubtopicId('');
  }, [selectedBatchId]);

  const filteredAssessments = assessments.filter(assessment => {
    const subtopic = subtopics.find(s => s.id === assessment.subtopicId);
    if (!subtopic) return false;
    const topic = topics.find(t => t.id === subtopic.topicId);
    if (!topic) return false;
    const chapter = chapters.find(c => c.id === topic.chapterId);
    if (!chapter) return false;
    const subject = subjects.find(s => s.id === chapter.subjectId);
    
    // Batch check
    const selectedBatch = batches.find(b => b.id === selectedBatchId);
    if (subject?.id !== selectedBatch?.subjectId) return false;

    // Subject filter
    if (filterSubjectId && subject.id !== filterSubjectId) return false;

    // Topic filter
    if (filterTopicId && topic.id !== filterTopicId) return false;

    // Subtopic filter
    if (filterSubtopicId && subtopic.id !== filterSubtopicId) return false;

    return true;
  });

  const handleAddAssessment = async (e: FormEvent) => {
    e.preventDefault();
    if (!creationState.subtopicId) return;
    try {
      await addDoc(collection(db, 'assessments'), {
        subtopicId: creationState.subtopicId,
        type: creationState.type,
        date: creationState.date,
        maxMarks: creationState.maxMarks,
        description: creationState.description,
        createdAt: new Date().toISOString()
      });
      setIsAddingAssessment(false);
      setCreationState({
        subjectId: '',
        chapterId: '',
        topicId: '',
        subtopicId: '',
        type: 'CW',
        date: new Date().toISOString().split('T')[0],
        maxMarks: 10,
        description: ''
      });
    } catch (error) {
      console.error('Error adding assessment', error);
    }
  };

  const handleMarkChange = async (studentId: string, assessmentId: string, marksObtained: number, maxMarks: number) => {
    const markId = `${studentId}_${assessmentId}`;
    try {
      await setDoc(doc(db, 'marks', markId), {
        studentId,
        assessmentId,
        marksObtained,
        maxMarks,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving mark', error);
    }
  };

  const toggleAssessmentSelection = (id: string) => {
    setSelectedAssessmentId(prev => prev === id ? null : id);
  };

  const currentBatch = batches.find(b => b.id === selectedBatchId);

  if (!selectedBatchId) {
    return (
      <div className="h-full min-h-[500px] premium-card flex flex-col items-center justify-center text-center p-12">
        <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
          <ClipboardList className="w-10 h-10 text-indigo-600 dark:text-indigo-400 opacity-40" />
        </div>
        <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">Assessments & Marks</h3>
        <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xs mb-10">Select a batch to manage its assessments and enter student marks.</p>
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

  const selectedAssessment = assessments.find(a => a.id === selectedAssessmentId);
  const filteredStudents = students.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Assessments Sidebar */}
      <div className="lg:col-span-4 space-y-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Assessments</h3>
              <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">Track progress</p>
            </div>
            <button 
              onClick={() => setIsAddingAssessment(true)}
              className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          {/* Batch Selector */}
          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-indigo-500 transition-colors">
              <Users className="w-4 h-4" />
            </div>
            <select 
              value={selectedBatchId || ''}
              onChange={(e) => {
                onSelectBatch(e.target.value);
                setSelectedAssessmentId(null);
              }}
              className="w-full pl-11 pr-10 py-4 bg-white dark:bg-zinc-900 border-2 border-zinc-100 dark:border-zinc-800 rounded-2xl text-sm font-black tracking-tight text-zinc-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none transition-all hover:border-zinc-200 dark:hover:border-zinc-700"
            >
              {batches.map(batch => (
                <option key={batch.id} value={batch.id}>{batch.name}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
              <ArrowRight className="w-4 h-4 rotate-90" />
            </div>
          </div>

          {/* Hierarchical Filters */}
          <div className="space-y-3">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Filters</p>
            <div className="grid grid-cols-1 gap-3">
              {/* Subject Filter */}
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <select 
                  value={filterSubjectId}
                  onChange={(e) => {
                    setFilterSubjectId(e.target.value);
                    setFilterTopicId('');
                    setFilterSubtopicId('');
                    setSelectedAssessmentId(null);
                  }}
                  className="w-full pl-10 pr-8 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none transition-all"
                >
                  <option value="">All Subjects</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              {/* Topic Filter */}
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <select 
                  disabled={!filterSubjectId}
                  value={filterTopicId}
                  onChange={(e) => {
                    setFilterTopicId(e.target.value);
                    setFilterSubtopicId('');
                    setSelectedAssessmentId(null);
                  }}
                  className="w-full pl-10 pr-8 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none transition-all disabled:opacity-50"
                >
                  <option value="">All Topics</option>
                  {topics.filter(t => {
                    const chapter = chapters.find(c => c.id === t.chapterId);
                    return chapter?.subjectId === filterSubjectId;
                  }).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>

              {/* Subtopic Filter */}
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                  <Hash className="w-3.5 h-3.5" />
                </div>
                <select 
                  disabled={!filterTopicId}
                  value={filterSubtopicId}
                  onChange={(e) => {
                    setFilterSubtopicId(e.target.value);
                    setSelectedAssessmentId(null);
                  }}
                  className="w-full pl-10 pr-8 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none transition-all disabled:opacity-50"
                >
                  <option value="">All Subtopics</option>
                  {subtopics.filter(s => s.topicId === filterTopicId).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 max-h-[calc(100vh-420px)] overflow-y-auto pr-2 custom-scrollbar">
          {filteredAssessments.map((assessment) => (
            <motion.div 
              layout
              key={assessment.id}
              onClick={() => toggleAssessmentSelection(assessment.id)}
              className={`p-6 rounded-[2rem] border-2 cursor-pointer transition-all duration-300 group relative overflow-hidden ${
                selectedAssessmentId === assessment.id 
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' 
                  : 'border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-indigo-500/50'
              }`}
            >
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    selectedAssessmentId === assessment.id 
                      ? 'bg-white/20 text-white' 
                      : assessment.type === 'Exam' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 
                        assessment.type === 'HW' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {assessment.type}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Calendar className={`w-3 h-3 ${selectedAssessmentId === assessment.id ? 'text-indigo-100' : 'text-zinc-400'}`} />
                    <span className={`text-[10px] font-bold ${selectedAssessmentId === assessment.id ? 'text-indigo-100' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {assessment.date}
                    </span>
                  </div>
                </div>
                <h4 className={`text-lg font-black tracking-tight font-display ${selectedAssessmentId === assessment.id ? 'text-white' : 'text-zinc-900 dark:text-white'}`}>
                  {subtopics.find(s => s.id === assessment.subtopicId)?.name || 'General Assessment'}
                </h4>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className={`w-3 h-3 ${selectedAssessmentId === assessment.id ? 'text-indigo-100' : 'text-indigo-600 dark:text-indigo-400'}`} />
                    <p className={`text-[10px] font-black uppercase tracking-widest ${selectedAssessmentId === assessment.id ? 'text-indigo-100' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      Max: {assessment.maxMarks}
                    </p>
                  </div>
                  <ArrowRight className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${selectedAssessmentId === assessment.id ? 'text-white' : 'text-zinc-300 dark:text-zinc-700'}`} />
                </div>
              </div>
              {selectedAssessmentId === assessment.id && (
                <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-white/10 blur-3xl rounded-full" />
              )}
            </motion.div>
          ))}
          {filteredAssessments.length === 0 && (
            <div className="py-12 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800">
              <p className="text-zinc-500 dark:text-zinc-400 font-bold text-sm">No assessments yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Marks Content */}
      <div className="lg:col-span-8">
        {!selectedAssessmentId ? (
          <div className="h-full min-h-[500px] premium-card flex flex-col items-center justify-center text-center p-12">
            <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
              <ClipboardList className="w-10 h-10 text-indigo-600 dark:text-indigo-400 opacity-40" />
            </div>
            <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">Enter Marks</h3>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xs">Select an assessment from the sidebar to begin entering student performance data.</p>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="premium-card min-h-[600px] flex flex-col"
          >
            <div className="p-10 border-b border-zinc-100 dark:border-zinc-800 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      selectedAssessment?.type === 'Exam' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 
                      selectedAssessment?.type === 'HW' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {selectedAssessment?.type}
                    </span>
                    <span className="text-xs font-bold text-zinc-400">{selectedAssessment?.date}</span>
                  </div>
                  <h3 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight font-display">
                    {subtopics.find(s => s.id === selectedAssessment?.subtopicId)?.name || 'Assessment Details'}
                  </h3>
                </div>
                <div className="flex items-center gap-3 px-6 py-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-500/20">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-xs font-black uppercase tracking-widest">Auto-saving</span>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input 
                  type="text"
                  placeholder="Search students..."
                  className="w-full pl-14 pr-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-10 space-y-4 custom-scrollbar">
              {filteredStudents.map((student) => {
                const mark = marks.find(m => m.studentId === student.id && m.assessmentId === selectedAssessmentId);
                const percentage = mark ? (mark.marksObtained / (selectedAssessment?.maxMarks || 1)) * 100 : 0;
                
                return (
                  <motion.div 
                    layout
                    key={student.id} 
                    className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-zinc-50 dark:bg-zinc-800/30 rounded-3xl border border-zinc-100 dark:border-zinc-800 group hover:border-indigo-500/30 transition-all"
                  >
                    <div className="flex items-center gap-4 mb-4 md:mb-0">
                      <div className="w-12 h-12 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center border border-zinc-100 dark:border-zinc-800 shadow-sm">
                        <User className="w-6 h-6 text-zinc-400" />
                      </div>
                      <div>
                        <p className="font-black text-zinc-900 dark:text-white tracking-tight">{student.name}</p>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Roll: {student.rollNumber}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-8">
                      {mark && (
                        <div className="hidden md:flex flex-col items-end gap-1.5 w-32">
                          <div className="flex justify-between w-full text-[10px] font-black uppercase tracking-widest text-zinc-400">
                            <span>Score</span>
                            <span>{Math.round(percentage)}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              className={`h-full rounded-full ${percentage > 80 ? 'bg-emerald-500' : percentage > 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            />
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-3">
                        <input 
                          type="number"
                          min="0"
                          max={selectedAssessment?.maxMarks}
                          placeholder="0"
                          className="w-24 px-4 py-3 bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 text-center font-black text-lg focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none transition-all focus:border-indigo-500"
                          value={mark?.marksObtained ?? ''}
                          onChange={(e) => handleMarkChange(student.id, selectedAssessmentId, Number(e.target.value), selectedAssessment?.maxMarks || 0)}
                        />
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Out of</span>
                          <span className="text-sm font-black text-zinc-900 dark:text-white">{selectedAssessment?.maxMarks}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              {filteredStudents.length === 0 && (
                <div className="py-20 text-center opacity-40">
                  <Users className="w-12 h-12 mx-auto mb-4" />
                  <p className="text-sm font-bold italic">No students found matching your search.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Add Assessment Modal */}
      <AnimatePresence>
        {isAddingAssessment && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl max-w-lg w-full p-10 border border-zinc-100 dark:border-zinc-800 overflow-y-auto max-h-[90vh] custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">New Assessment</h3>
                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">
                    For <span className="text-indigo-600 dark:text-indigo-400">{currentBatch?.name || 'Selected Batch'}</span>
                  </p>
                </div>
                <button 
                  onClick={() => setIsAddingAssessment(false)}
                  className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleAddAssessment} className="space-y-8">
                {/* Hierarchical Selection */}
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                        <BookOpen className="w-3 h-3" /> Subject
                      </label>
                      <select 
                        required
                        className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none"
                        value={creationState.subjectId}
                        onChange={e => setCreationState({...creationState, subjectId: e.target.value, chapterId: '', topicId: '', subtopicId: ''})}
                      >
                        <option value="">Select Subject</option>
                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                        <Layers className="w-3 h-3" /> Chapter
                      </label>
                      <select 
                        required
                        disabled={!creationState.subjectId}
                        className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none disabled:opacity-50"
                        value={creationState.chapterId}
                        onChange={e => setCreationState({...creationState, chapterId: e.target.value, topicId: '', subtopicId: ''})}
                      >
                        <option value="">Select Chapter</option>
                        {chapters.filter(c => c.subjectId === creationState.subjectId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                        <Target className="w-3 h-3" /> Topic
                      </label>
                      <select 
                        required
                        disabled={!creationState.chapterId}
                        className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none disabled:opacity-50"
                        value={creationState.topicId}
                        onChange={e => setCreationState({...creationState, topicId: e.target.value, subtopicId: ''})}
                      >
                        <option value="">Select Topic</option>
                        {topics.filter(t => t.chapterId === creationState.chapterId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                        <Hash className="w-3 h-3" /> Subtopic
                      </label>
                      <select 
                        required
                        disabled={!creationState.topicId}
                        className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none disabled:opacity-50"
                        value={creationState.subtopicId}
                        onChange={e => setCreationState({...creationState, subtopicId: e.target.value})}
                      >
                        <option value="">Select Subtopic</option>
                        {subtopics.filter(s => s.topicId === creationState.topicId).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Type</label>
                    <select 
                      className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none"
                      value={creationState.type}
                      onChange={e => setCreationState({...creationState, type: e.target.value as AssessmentType})}
                    >
                      <option value="CW">Classwork</option>
                      <option value="HW">Homework</option>
                      <option value="Exam">Exam</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Max Marks</label>
                    <input 
                      type="number"
                      className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                      value={creationState.maxMarks}
                      onChange={e => setCreationState({...creationState, maxMarks: Number(e.target.value)})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Date</label>
                    <input 
                      type="date"
                      className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                      value={creationState.date}
                      onChange={e => setCreationState({...creationState, date: e.target.value})}
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={!creationState.subtopicId}
                  className={`w-full py-5 rounded-2xl font-black text-sm transition-all shadow-xl mt-4 flex items-center justify-center gap-3 ${
                    creationState.subtopicId 
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20' 
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-5 h-5" />
                  Create Assessment
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
