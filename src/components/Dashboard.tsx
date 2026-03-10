import { useState } from 'react';
import { Batch } from '../types';
import { Users, BookOpen, TrendingUp, AlertCircle, ArrowUpRight, Calendar, GraduationCap, Sparkles, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { seedDemoData } from '../utils/demoData';
import { auth } from '../firebase';

interface DashboardProps {
  batches: Batch[];
  selectedBatchId: string | null;
  onSelectBatch: (id: string) => void;
}

export function Dashboard({ batches, selectedBatchId, onSelectBatch }: DashboardProps) {
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeedData = async () => {
    if (!auth.currentUser) return;
    setIsSeeding(true);
    try {
      await seedDemoData(auth.currentUser.uid);
      // Data will refresh via onSnapshot listeners in App.tsx
    } catch (error) {
      console.error(error);
    } finally {
      setIsSeeding(false);
    }
  };

  const colorMap: Record<string, { bg: string; text: string; darkText: string }> = {
    indigo: { bg: 'bg-indigo-500/10', text: 'text-indigo-600', darkText: 'dark:text-indigo-400' },
    emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-600', darkText: 'dark:text-emerald-400' },
    amber: { bg: 'bg-amber-500/10', text: 'text-amber-600', darkText: 'dark:text-amber-400' },
    rose: { bg: 'bg-rose-500/10', text: 'text-rose-600', darkText: 'dark:text-rose-400' },
  };

  const stats = [
    { label: 'Active Batches', value: batches.length, icon: Users, color: 'indigo', trend: '+12%' },
    { label: 'Total Students', value: '124', icon: GraduationCap, color: 'emerald', trend: '+5%' },
    { label: 'Avg. Attendance', value: '94%', icon: Calendar, color: 'amber', trend: '+2%' },
    { label: 'Performance', value: '82%', icon: TrendingUp, color: 'rose', trend: '+8%' },
  ];

  return (
    <div className="space-y-12">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tight font-display mb-2">
            Welcome back, <span className="text-indigo-600 dark:text-indigo-400">Professor</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">Here's what's happening with your batches today.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSeedData}
            disabled={isSeeding}
            className="px-6 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-sm font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSeeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-500" />}
            {isSeeding ? 'Seeding...' : 'Seed Demo Data'}
          </button>
          <button className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20">
            Create Assessment
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="premium-card p-8 group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowUpRight className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
            </div>
            <div className="flex items-center justify-between mb-6">
              <div className={`p-4 rounded-2xl ${colorMap[stat.color]?.bg} ${colorMap[stat.color]?.text} ${colorMap[stat.color]?.darkText}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg">
                {stat.trend}
              </span>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-widest">{stat.label}</p>
            <h3 className="text-4xl font-black text-zinc-900 dark:text-white mt-2 font-display tracking-tight">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Batches Selection */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Your Active Batches</h3>
            <button className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline">View All</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {batches.map((batch) => (
              <button
                key={batch.id}
                onClick={() => onSelectBatch(batch.id)}
                className={`p-8 rounded-[2rem] border-2 text-left transition-all duration-500 group relative overflow-hidden ${
                  selectedBatchId === batch.id 
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xl shadow-indigo-600/30' 
                    : 'border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-indigo-500/50 hover:shadow-xl'
                }`}
              >
                <div className="relative z-10">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
                    selectedBatchId === batch.id ? 'bg-white/20' : 'bg-indigo-50 dark:bg-indigo-500/10'
                  }`}>
                    <GraduationCap className={`w-6 h-6 ${selectedBatchId === batch.id ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                  </div>
                  <h4 className={`text-xl font-black tracking-tight font-display ${selectedBatchId === batch.id ? 'text-white' : 'text-zinc-900 dark:text-white'}`}>
                    {batch.name}
                  </h4>
                  <p className={`text-sm mt-1 font-medium ${selectedBatchId === batch.id ? 'text-indigo-100' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {batch.academicYear}
                  </p>
                  <div className="mt-8 flex items-center gap-2">
                    <span className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-full ${
                      selectedBatchId === batch.id ? 'bg-white/20 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}>
                      {batch.description || 'General Batch'}
                    </span>
                  </div>
                </div>
                {selectedBatchId === batch.id && (
                  <motion.div 
                    layoutId="batchGlow"
                    className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 blur-3xl rounded-full"
                  />
                )}
              </button>
            ))}
            {batches.length === 0 && (
              <div className="col-span-full py-20 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800">
                <Users className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                <p className="text-zinc-500 dark:text-zinc-400 font-bold">No batches found. Create your first batch to begin.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-1 space-y-8">
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight font-display">Performance Insights</h3>
          <div className="premium-card p-8 space-y-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-black text-zinc-900 dark:text-white">Attention Required</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">3 students falling behind in Math</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-zinc-400">
                <span>Batch Progress</span>
                <span>82%</span>
              </div>
              <div className="h-3 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '82%' }}
                  className="h-full bg-indigo-600 rounded-full"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400 italic leading-relaxed">
                "Based on recent assessments, Batch A is showing significant improvement in Chapter 3 topics."
              </p>
            </div>
            
            <button className="w-full py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl text-sm font-black hover:scale-[1.02] transition-all">
              Generate AI Analysis
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
