import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc } from 'firebase/firestore';
import { Subject, Chapter, Topic, Subtopic, Batch } from '../types';
import { ChevronRight, FolderOpen, Book, Layers, ListTree } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AcademicStructureProps {
  selectedBatchId: string | null;
}

export function AcademicStructure({ selectedBatchId }: AcademicStructureProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    let isSubscribed = true;

    // Fetch the global General SSC Math subject
    const q = query(collection(db, 'subjects'), where('isGlobal', '==', true), where('curriculumType', '==', 'SSC_MATH'));
    const unsubSubject = onSnapshot(q, (snap) => {
      if (!isSubscribed) return;
      if (!snap.empty) {
        const sDoc = snap.docs[0];
        const subjectData = { id: sDoc.id, ...sDoc.data() } as Subject;
        setSubjects([subjectData]);
        // Expand by default
        setExpanded(prev => ({ ...prev, [sDoc.id]: true }));
        
        const subjectId = sDoc.id;

        // Fetch chapters for this subject
        const unsubChapters = onSnapshot(query(collection(db, 'chapters'), where('subjectId', '==', subjectId)), (s) => {
          if (isSubscribed) {
            setChapters(s.docs.map(d => ({ id: d.id, ...d.data() } as Chapter)).sort((a, b) => a.weight - b.weight));
          }
        });

        // Fetch topics and subtopics
        const unsubTopics = onSnapshot(collection(db, 'topics'), (s) => {
          if (isSubscribed) {
            setTopics(s.docs.map(d => ({ id: d.id, ...d.data() } as Topic)).sort((a, b) => a.weight - b.weight));
          }
        });

        const unsubSubtopics = onSnapshot(collection(db, 'subtopics'), (s) => {
          if (isSubscribed) {
            setSubtopics(s.docs.map(d => ({ id: d.id, ...d.data() } as Subtopic)).sort((a, b) => a.weight - b.weight));
            setIsLoading(false);
          }
        });

        return () => {
          unsubChapters();
          unsubTopics();
          unsubSubtopics();
        };
      } else {
        setSubjects([]);
        setIsLoading(false);
      }
    });

    return () => { 
      isSubscribed = false;
      unsubSubject();
    };
  }, []);

  const toggleExpand = (id: string) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  if (!selectedBatchId) {
    return (
      <div className="h-full min-h-[500px] premium-card flex flex-col items-center justify-center text-center p-12">
        <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
          <ListTree className="w-10 h-10 text-indigo-600 dark:text-indigo-400 opacity-40" />
        </div>
        <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">Curriculum Hierarchy</h3>
        <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xs">Select a batch to manage its subjects, chapters, and topics.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-20 relative">
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-[500px] flex flex-col items-center justify-center space-y-6"
          >
            <div className="w-16 h-16 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-zinc-500 font-black uppercase tracking-widest text-xs">Loading Curriculum...</p>
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-10"
          >
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h3 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Curriculum Hierarchy</h3>
                <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">View the academic structure for this batch.</p>
              </div>
            </div>

            {/* Hierarchy List */}
            <div className="space-y-6">
              {subjects.map(subject => (
                <motion.div 
                  layout
                  key={subject.id} 
                  className="premium-card overflow-hidden group"
                >
                  <div 
                    className={`p-8 flex items-center justify-between cursor-pointer transition-colors ${expanded[subject.id] ? 'bg-indigo-50/30 dark:bg-indigo-500/5' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30'}`}
                    onClick={() => toggleExpand(subject.id)}
                  >
                    <div className="flex items-center gap-6">
                      <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center transition-all ${expanded[subject.id] ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'}`}>
                        <Book className="w-7 h-7" />
                      </div>
                      <div>
                        <h4 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight font-display">{subject.name}</h4>
                        <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mt-1">
                          {chapters.filter(c => c.subjectId === subject.id).length} Chapters
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${expanded[subject.id] ? 'bg-indigo-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'}`}>
                        <ChevronRight className={`w-5 h-5 transition-transform duration-500 ${expanded[subject.id] ? 'rotate-90' : ''}`} />
                      </div>
                    </div>
                  </div>

                  <AnimatePresence>
                    {expanded[subject.id] && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden bg-zinc-50/30 dark:bg-zinc-900/30 border-t border-zinc-100 dark:border-zinc-800"
                      >
                        <div className="p-8 space-y-8">
                          {chapters.filter(c => c.subjectId === subject.id).map(chapter => (
                            <div key={chapter.id} className="ml-8 border-l-2 border-zinc-200 dark:border-zinc-800 pl-8 space-y-6 relative">
                              <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-zinc-200 dark:bg-zinc-800 border-4 border-zinc-50 dark:border-zinc-900" />
                              
                              <div className="flex items-center justify-between group/chapter">
                                <div>
                                  <h5 className="text-lg font-black text-zinc-800 dark:text-zinc-200 tracking-tight font-display flex items-center gap-3">
                                    <FolderOpen className="w-5 h-5 text-indigo-500/50" />
                                    {chapter.name}
                                  </h5>
                                  {chapter.description && (
                                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1 ml-8">
                                      {chapter.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {topics.filter(t => t.chapterId === chapter.id).map(topic => (
                                  <motion.div 
                                    layout
                                    key={topic.id} 
                                    className="flex items-center justify-between p-5 bg-white dark:bg-zinc-800/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm group/topic hover:border-indigo-500/30 transition-all"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                      <span className="text-sm font-bold text-zinc-600 dark:text-zinc-300">{topic.name}</span>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            </div>
                          ))}
                          {chapters.filter(c => c.subjectId === subject.id).length === 0 && (
                            <div className="py-10 text-center opacity-40">
                              <Layers className="w-10 h-10 mx-auto mb-3" />
                              <p className="text-sm font-bold italic">No chapters added yet.</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
              {subjects.length === 0 && (
                <div className="py-20 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-[3rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800">
                  <Book className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                  <p className="text-zinc-500 dark:text-zinc-400 font-bold">No subject linked to this batch. Link a subject in Batch Management.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
