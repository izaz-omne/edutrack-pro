import { useState, useEffect, FormEvent } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, updateDoc, getDocs } from 'firebase/firestore';
import { Batch, Student, Subject } from '../types';
import { Plus, Trash2, UserPlus, X, Users, GraduationCap, Calendar, Search, MoreVertical, ExternalLink, Edit2, Book } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentProfile } from './StudentProfile';
import { seedGlobalCurriculum } from '../utils/sscCurriculum';

interface BatchManagementProps {
  batches: Batch[];
}

export function BatchManagement({ batches }: BatchManagementProps) {
  const [isAddingBatch, setIsAddingBatch] = useState(false);
  const [isEditingBatch, setIsEditingBatch] = useState<Batch | null>(null);
  const [newBatch, setNewBatch] = useState({ name: '', academicYear: '2025-26', description: '', subjectId: '' });
  const [selectedBatchForStudents, setSelectedBatchForStudents] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', rollNumber: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [globalSubjects, setGlobalSubjects] = useState<Subject[]>([]);
  
  const [confirmDelete, setConfirmDelete] = useState<{ id: string, type: 'batch' | 'student' } | null>(null);

  useEffect(() => {
    const fetchGlobalSubjects = async () => {
      // Ensure global curriculum is seeded
      await seedGlobalCurriculum();
      
      const q = query(collection(db, 'subjects'), where('isGlobal', '==', true));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Subject));
        setGlobalSubjects(list);
        if (list.length > 0 && !newBatch.subjectId) {
          setNewBatch(prev => ({ ...prev, subjectId: list[0].id }));
        }
      });
      return unsubscribe;
    };
    
    const unsub = fetchGlobalSubjects();
    return () => {
      unsub.then(u => typeof u === 'function' && u());
    };
  }, []);

  useEffect(() => {
    if (!selectedBatchForStudents) return;
    const q = query(collection(db, 'students'), where('batchId', '==', selectedBatchForStudents));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)));
    });
    return () => unsubscribe();
  }, [selectedBatchForStudents]);

  const handleAddBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, 'batches'), {
        ...newBatch,
        teacherId: auth.currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setIsAddingBatch(false);
      setNewBatch({ name: '', academicYear: '2025-26', description: '', subjectId: globalSubjects[0]?.id || '' });
    } catch (error) {
      console.error('Error adding batch', error);
    }
  };

  const handleUpdateBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!isEditingBatch) return;
    try {
      const { id, ...data } = isEditingBatch;
      await updateDoc(doc(db, 'batches', id), data);
      setIsEditingBatch(null);
    } catch (error) {
      console.error('Error updating batch', error);
    }
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBatchForStudents) return;
    try {
      await addDoc(collection(db, 'students'), {
        ...newStudent,
        batchId: selectedBatchForStudents,
        createdAt: new Date().toISOString()
      });
      setIsAddingStudent(false);
      setNewStudent({ name: '', rollNumber: '' });
    } catch (error) {
      console.error('Error adding student', error);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'batch') {
        await deleteDoc(doc(db, 'batches', confirmDelete.id));
        if (selectedBatchForStudents === confirmDelete.id) {
          setSelectedBatchForStudents(null);
        }
      } else {
        await deleteDoc(doc(db, 'students', confirmDelete.id));
      }
      setConfirmDelete(null);
    } catch (error) {
      console.error('Error deleting', error);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.rollNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 h-full">
      {/* Batches Sidebar */}
      {!selectedStudent && (
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full lg:w-80 shrink-0 space-y-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Batches</h3>
              <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">Manage your classes</p>
            </div>
            <button 
              onClick={() => setIsAddingBatch(true)}
              className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
            {batches.map((batch) => (
              <motion.div 
                layout
                key={batch.id}
                onClick={() => setSelectedBatchForStudents(batch.id)}
                className={`p-6 rounded-[2rem] border-2 cursor-pointer transition-all duration-300 group relative overflow-hidden ${
                  selectedBatchForStudents === batch.id 
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' 
                    : 'border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-indigo-500/50'
                }`}
              >
                <div className="flex justify-between items-start relative z-10">
                  <div className="flex gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                      selectedBatchForStudents === batch.id ? 'bg-white/20' : 'bg-indigo-50 dark:bg-indigo-500/10'
                    }`}>
                      <GraduationCap className={`w-6 h-6 ${selectedBatchForStudents === batch.id ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                    </div>
                    <div>
                      <h4 className={`font-black tracking-tight font-display ${selectedBatchForStudents === batch.id ? 'text-white' : 'text-zinc-900 dark:text-white'}`}>
                        {batch.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className={`w-3 h-3 ${selectedBatchForStudents === batch.id ? 'text-indigo-100' : 'text-zinc-400'}`} />
                        <p className={`text-[10px] font-bold uppercase tracking-widest ${selectedBatchForStudents === batch.id ? 'text-indigo-100' : 'text-zinc-500 dark:text-zinc-400'}`}>
                          {batch.academicYear}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setIsEditingBatch(batch); }}
                      className={`p-2 rounded-xl transition-colors ${
                        selectedBatchForStudents === batch.id ? 'hover:bg-white/20 text-white/60 hover:text-white' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-300 dark:text-zinc-600 hover:text-indigo-600'
                      }`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setConfirmDelete({ id: batch.id, type: 'batch' }); }}
                      className={`p-2 rounded-xl transition-colors ${
                        selectedBatchForStudents === batch.id ? 'hover:bg-white/20 text-white/60 hover:text-white' : 'hover:bg-rose-50 dark:hover:bg-rose-500/10 text-zinc-300 dark:text-zinc-600 hover:text-rose-500'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {selectedBatchForStudents === batch.id && (
                  <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-white/10 blur-3xl rounded-full" />
                )}
              </motion.div>
            ))}
            {batches.length === 0 && (
              <div className="py-12 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800">
                <p className="text-zinc-500 dark:text-zinc-400 font-bold text-sm">No batches yet.</p>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Students Content */}
      <div className="flex-1 min-w-0">
        {selectedStudent ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <StudentProfile 
              student={selectedStudent} 
              batch={batches.find(b => b.id === selectedBatchForStudents)!}
              onBack={() => setSelectedStudent(null)}
            />
          </motion.div>
        ) : !selectedBatchForStudents ? (
          <div className="h-full min-h-[500px] premium-card flex flex-col items-center justify-center text-center p-12">
            <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-[2.5rem] flex items-center justify-center mb-8">
              <Users className="w-10 h-10 text-indigo-600 dark:text-indigo-400 opacity-40" />
            </div>
            <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">Select a Batch</h3>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xs">Choose a batch from the sidebar to manage students and enrollment.</p>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="premium-card min-h-[600px] flex flex-col"
          >
            <div className="p-6 lg:p-10 border-b border-zinc-100 dark:border-zinc-800 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h3 className="text-2xl lg:text-3xl font-black text-zinc-900 dark:text-white tracking-tight font-display">
                    {batches.find(b => b.id === selectedBatchForStudents)?.name}
                  </h3>
                  <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">Student Enrollment & Profiles</p>
                </div>
                <button 
                  onClick={() => setIsAddingStudent(true)}
                  className="flex items-center justify-center gap-3 px-6 lg:px-8 py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl hover:scale-[1.02] transition-all font-black text-sm shadow-xl shadow-zinc-900/20 dark:shadow-white/10"
                >
                  <UserPlus className="w-5 h-5" />
                  Enroll Student
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input 
                  type="text"
                  placeholder="Search by name or roll number..."
                  className="w-full pl-14 pr-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="px-6 lg:px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Roll Number</th>
                    <th className="px-6 lg:px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Student Name</th>
                    <th className="px-6 lg:px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
                  {filteredStudents.map((student) => (
                    <motion.tr 
                      layout
                      key={student.id} 
                      onClick={() => setSelectedStudent(student)}
                      className="group hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors cursor-pointer"
                    >
                      <td className="px-6 lg:px-10 py-6">
                        <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 rounded-lg">
                          {student.rollNumber}
                        </span>
                      </td>
                      <td className="px-6 lg:px-10 py-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 font-bold text-xs">
                            {student.name.charAt(0)}
                          </div>
                          <span className="font-bold text-zinc-900 dark:text-white">{student.name}</span>
                        </div>
                      </td>
                      <td className="px-6 lg:px-10 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSelectedStudent(student); }}
                            className="p-2 lg:p-3 text-zinc-300 dark:text-zinc-600 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-xl transition-all"
                            title="View Profile"
                          >
                            <ExternalLink className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setConfirmDelete({ id: student.id, type: 'student' }); }}
                            className="p-2 lg:p-3 text-zinc-300 dark:text-zinc-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                            title="Delete Student"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 lg:px-10 py-20 text-center">
                        <div className="flex flex-col items-center opacity-40">
                          <Users className="w-12 h-12 mb-4" />
                          <p className="text-zinc-500 dark:text-zinc-400 font-bold italic">
                            No students found matching your search.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 text-center border border-zinc-100 dark:border-zinc-800"
            >
              <div className="w-20 h-20 bg-rose-50 dark:bg-rose-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-8">
                <Trash2 className="w-10 h-10 text-rose-600 dark:text-rose-400" />
              </div>
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-3">Confirm Deletion</h3>
              <p className="text-zinc-500 dark:text-zinc-400 font-medium mb-10">
                Are you sure you want to delete this {confirmDelete.type}? This action is permanent and cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl font-black text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 py-4 bg-rose-600 text-white rounded-2xl font-black text-sm hover:bg-rose-700 transition-colors shadow-lg shadow-rose-600/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isAddingBatch && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-zinc-100 dark:border-zinc-800"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">New Batch</h3>
                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">Create a new class</p>
                </div>
                <button 
                  onClick={() => setIsAddingBatch(false)}
                  className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleAddBatch} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Batch Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. Grade 10 - Section A"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={newBatch.name}
                    onChange={e => setNewBatch({...newBatch, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Academic Year</label>
                  <input 
                    required
                    type="text" 
                    placeholder="2025-26"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={newBatch.academicYear}
                    onChange={e => setNewBatch({...newBatch, academicYear: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Linked Subject</label>
                  <div className="relative">
                    <Book className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <select 
                      required
                      className="w-full pl-14 pr-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none"
                      value={newBatch.subjectId}
                      onChange={e => setNewBatch({...newBatch, subjectId: e.target.value})}
                    >
                      {globalSubjects.map(subject => (
                        <option key={subject.id} value={subject.id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20 mt-4">
                  Create Batch
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {isEditingBatch && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-zinc-100 dark:border-zinc-800"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Edit Batch</h3>
                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">Update class details</p>
                </div>
                <button 
                  onClick={() => setIsEditingBatch(null)}
                  className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleUpdateBatch} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Batch Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. Grade 10 - Section A"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={isEditingBatch.name}
                    onChange={e => setIsEditingBatch({...isEditingBatch, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Academic Year</label>
                  <input 
                    required
                    type="text" 
                    placeholder="2025-26"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={isEditingBatch.academicYear}
                    onChange={e => setIsEditingBatch({...isEditingBatch, academicYear: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Linked Subject</label>
                  <div className="relative">
                    <Book className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <select 
                      required
                      className="w-full pl-14 pr-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium appearance-none"
                      value={isEditingBatch.subjectId || ''}
                      onChange={e => setIsEditingBatch({...isEditingBatch, subjectId: e.target.value})}
                    >
                      <option value="" disabled>Select a subject</option>
                      {globalSubjects.map(subject => (
                        <option key={subject.id} value={subject.id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20 mt-4">
                  Update Batch
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {isAddingStudent && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-md flex items-center justify-center z-[100] p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-zinc-100 dark:border-zinc-800"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Enroll Student</h3>
                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-1">Add to {batches.find(b => b.id === selectedBatchForStudents)?.name}</p>
                </div>
                <button 
                  onClick={() => setIsAddingStudent(false)}
                  className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleAddStudent} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Student Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="Full Name"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={newStudent.name}
                    onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Roll Number</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. 2025001"
                    className="w-full px-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none font-medium"
                    value={newStudent.rollNumber}
                    onChange={e => setNewStudent({...newStudent, rollNumber: e.target.value})}
                  />
                </div>
                <button type="submit" className="w-full py-5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl font-black text-sm hover:scale-[1.02] transition-all shadow-xl shadow-zinc-900/20 dark:shadow-white/10 mt-4">
                  Add Student
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
