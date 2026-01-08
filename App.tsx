import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, ChevronRight, ChevronLeft, Download, Sparkles, Loader2, Scale, TrendingUp, ArrowRight, Star } from 'lucide-react';
import { AppStep, Assignment, Rubric, StudentSubmission } from './types';
import { GlassCard, GlassInput, GlassTextArea, PrimaryButton, SecondaryButton, StepIndicator } from './components/GlassUI';
import { parseRubricFromImage, gradeStudentSubmission } from './services/geminiService';

const App: React.FC = () => {
  // State
  const [currentStep, setCurrentStep] = useState<AppStep>(AppStep.LANDING);
  const [assignment, setAssignment] = useState<Assignment>({ title: '', description: '' });
  
  const [rubric, setRubric] = useState<Rubric>({ 
    rawFile: null, 
    parsedCriteria: [], 
    isParsing: false 
  });
  
  const [students, setStudents] = useState<StudentSubmission[]>([]);
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);

  // --- Handlers ---
  const handleAssignmentChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setAssignment({ ...assignment, [e.target.name]: e.target.value });
  };

  const handleRubricUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setRubric(prev => ({ ...prev, rawFile: file, isParsing: true }));
      try {
        const criteria = await parseRubricFromImage(file);
        setRubric(prev => ({ ...prev, parsedCriteria: criteria, isParsing: false }));
      } catch (err) {
        console.error(err);
        alert("Failed to analyze rubric. Please try a clearer image.");
        setRubric(prev => ({ ...prev, isParsing: false }));
      }
    }
  };

  const handleStudentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        status: 'pending' as const
      }));
      setStudents(prev => [...prev, ...newFiles]);
    }
  };

  const startGrading = async () => {
    setCurrentStep(AppStep.RESULTS);
    const studentsToGrade = [...students];
    for (let i = 0; i < studentsToGrade.length; i++) {
        const student = studentsToGrade[i];
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, status: 'grading' } : s));
        try {
            const result = await gradeStudentSubmission(
                student.file, 
                rubric.parsedCriteria, 
                assignment,
                rubric.rawFile
            );
            setStudents(prev => prev.map(s => 
                s.id === student.id ? { ...s, status: 'completed', result } : s
            ));
        } catch (error) {
            console.error(`Error grading ${student.file.name}`, error);
            setStudents(prev => prev.map(s => 
                s.id === student.id ? { ...s, status: 'error' } : s
            ));
        }
    }
  };

  const exportCSV = () => {
    const headers = ["Student Name", "File", "Total Score", ...rubric.parsedCriteria.map(c => c.name)];
    const rows = students
        .filter(s => s.status === 'completed' && s.result)
        .map(s => {
            const r = s.result!;
            const critScores = rubric.parsedCriteria.map(c => {
                const cr = r.criterionResults.find(res => res.criterionName === c.name || res.criterionName.includes(c.name));
                return cr ? cr.score : 0;
            });
            return [r.studentName, r.fileName, r.totalScore, ...critScores].join(",");
        });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${assignment.title.replace(/\s+/g, '_')}_Results.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Views ---

  const renderLanding = () => (
    <div className="max-w-7xl mx-auto py-10 md:py-20 relative z-10 px-4 md:px-8">
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
        {/* Typography Section */}
        <div className="space-y-8 md:space-y-12 animate-enter">
            <div className="space-y-6 md:space-y-8">
               <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-liquid shadow-sm backdrop-blur-md">
                 <Sparkles className="w-4 h-4 text-sky-600" />
                 <span className="text-xs font-bold text-sky-900 uppercase tracking-widest">Next Gen Grading</span>
               </div>
               
               <h1 className="text-5xl md:text-6xl lg:text-8xl font-medium tracking-tighter text-slate-900 leading-[1.05]">
                 Teaching First.<br />
                 <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600">Grading Second.</span>
               </h1>
            </div>

            <p className="text-lg md:text-xl text-slate-600 font-light leading-relaxed max-w-lg">
                 An intelligent, liquid interface that automates assessment. 
                 <span className="text-slate-900 font-medium"> Vibrant, transparent, and effortlessly powerful.</span>
            </p>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 md:gap-8 pt-4">
                <PrimaryButton onClick={() => setCurrentStep(AppStep.SETUP)} className="!shadow-xl shadow-sky-500/20 w-full sm:w-auto">
                    Start Grading <ArrowRight className="w-4 h-4 ml-1 opacity-50" />
                </PrimaryButton>
                <div className="flex items-center gap-3 text-sm text-slate-500">
                   <div className="flex -space-x-2">
                      {[1,2,3].map(i => (
                        <div key={i} className="w-8 h-8 rounded-full bg-white/40 backdrop-blur-sm border border-white/40 shadow-sm ring-2 ring-white/20" />
                      ))}
                   </div>
                   <span>Used by 1,000+ teachers</span>
                </div>
            </div>
        </div>

        {/* Visual Section: Floating Glass Stack */}
        <div className="relative h-[500px] lg:h-[600px] animate-enter delay-200 hidden md:block perspective-1000">
             <div className="absolute top-20 right-20 w-40 h-40 bg-pink-400 rounded-full blur-[60px] opacity-40 animate-pulse"></div>

             <GlassCard className="absolute top-10 right-10 w-80 h-80 z-20 !rounded-[3rem] p-10 flex flex-col justify-between backdrop-blur-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] hover:-translate-y-2 transition-transform duration-500 !bg-white/40">
                <div className="space-y-2">
                   <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-white/80 to-sky-50/50 backdrop-blur-md flex items-center justify-center text-sky-600 shadow-sm">
                      <Star className="w-6 h-6 fill-current" />
                   </div>
                   <h3 className="text-2xl font-bold text-slate-800 mt-4">Criterion A</h3>
                   <p className="text-slate-500 leading-relaxed font-medium">Demonstrates excellent understanding.</p>
                </div>
                <div className="text-5xl font-light text-slate-900 tracking-tighter">8<span className="text-xl text-slate-400 font-normal">/8</span></div>
             </GlassCard>

             <GlassCard className="absolute bottom-20 left-10 w-72 h-auto z-30 !rounded-[2.5rem] p-8 !bg-white/40 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.15)] animate-float" style={{ animationDuration: '6s' }}>
                 <div className="flex items-center gap-3 mb-6">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span className="font-bold text-slate-700">Feedback Ready</span>
                 </div>
                 <div className="space-y-3">
                    <div className="h-2 w-full bg-slate-200/50 rounded-full overflow-hidden">
                       <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 w-3/4 rounded-full" />
                    </div>
                    <div className="h-2 w-2/3 bg-slate-200/50 rounded-full" />
                 </div>
             </GlassCard>
        </div>
      </div>
    </div>
  );

  const renderSetup = () => (
    <div className="max-w-3xl mx-auto animate-enter z-10 relative px-4">
      <div className="text-center mb-10 md:mb-16">
        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Assignment Context</h2>
        <p className="text-slate-500 mt-2 md:mt-3 text-lg font-medium">Define the scope for the AI.</p>
      </div>
      
      <GlassCard className="p-6 md:p-12 space-y-8 md:space-y-10 !rounded-3xl md:!rounded-[3rem] shadow-2xl shadow-sky-900/5 ring-1 ring-white/50">
        <div className="space-y-4">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-2">Title</label>
          <GlassInput 
            name="title" 
            placeholder="e.g. Comparative Essay" 
            value={assignment.title}
            onChange={handleAssignmentChange}
            autoFocus
          />
        </div>
        <div className="space-y-4">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-2">Task Prompt</label>
          <GlassTextArea 
            name="description" 
            placeholder="What were the students asked to do?" 
            rows={5}
            value={assignment.description}
            onChange={handleAssignmentChange}
          />
        </div>
        <div className="flex justify-end pt-4 md:pt-6">
          <PrimaryButton 
            onClick={() => setCurrentStep(AppStep.RUBRIC)}
            disabled={!assignment.title || !assignment.description}
            className="w-full md:w-auto"
          >
            Continue <ChevronRight className="w-4 h-4" />
          </PrimaryButton>
        </div>
      </GlassCard>
    </div>
  );

  const renderRubric = () => (
    <div className="max-w-6xl mx-auto animate-enter z-10 relative px-4">
      <div className="text-center mb-10 md:mb-12">
        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">The Rubric</h2>
        <p className="text-slate-500 mt-2 md:mt-3 text-lg font-medium">Upload the standard for assessment.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 min-h-[400px] md:h-[600px]">
        <div className="h-64 md:h-full">
            <label className="group h-full w-full flex flex-col items-center justify-center rounded-3xl md:rounded-[3rem] border-2 border-dashed border-slate-300/60 hover:border-sky-400 bg-white/10 hover:bg-white/20 transition-all duration-500 cursor-pointer relative overflow-hidden backdrop-blur-md">
                <input 
                  type="file" 
                  accept="image/*,application/pdf"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                  onChange={handleRubricUpload}
                />
                
                <div className="w-20 h-20 md:w-24 md:h-24 bg-white/60 backdrop-blur-sm rounded-3xl flex items-center justify-center mb-6 md:mb-8 shadow-lg shadow-sky-900/5 group-hover:scale-110 group-hover:-translate-y-2 transition-transform duration-500">
                    <Upload className="w-8 h-8 text-sky-500 group-hover:text-sky-600 transition-colors" />
                </div>
                <h3 className="text-lg md:text-xl font-bold text-slate-700">Upload Rubric</h3>
                <p className="text-slate-400 mt-2 font-medium">Drag & drop or click</p>
            </label>
        </div>

        <div className="h-96 md:h-full">
            <GlassCard className="h-full flex flex-col !rounded-3xl md:!rounded-[3rem] bg-white/20 border border-white/50">
                {rubric.isParsing ? (
                    <div className="flex-1 flex flex-col items-center justify-center">
                        <Loader2 className="w-10 h-10 text-sky-500 animate-spin mb-6" />
                        <p className="text-slate-500 font-bold">Extracting criteria...</p>
                    </div>
                ) : rubric.parsedCriteria.length > 0 ? (
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4">
                        <div className="flex justify-between items-center mb-4 md:mb-6 px-2">
                             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Extracted Criteria</span>
                             <span className="bg-white/40 text-sky-700 px-3 py-1 rounded-full text-xs font-bold shadow-sm backdrop-blur-sm">{rubric.parsedCriteria.length} Items</span>
                        </div>
                        {rubric.parsedCriteria.map((crit) => (
                            <div key={crit.id} className="bg-white/30 backdrop-blur-sm p-4 md:p-6 rounded-2xl md:rounded-[2rem] shadow-sm border border-white/40 hover:bg-white/50 transition-colors">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-bold text-slate-800 text-base md:text-lg">{crit.name}</h4>
                                    <span className="text-xs font-bold bg-white/60 text-slate-600 px-3 py-1 rounded-full shadow-sm whitespace-nowrap ml-2">Max: {crit.maxScore}</span>
                                </div>
                                <p className="text-sm text-slate-600 leading-relaxed font-medium opacity-80">{crit.description}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                        <FileText className="w-16 h-16 mb-4 opacity-30" />
                        <p className="font-medium">No document loaded</p>
                    </div>
                )}
            </GlassCard>
        </div>
      </div>

      <div className="flex justify-between items-center pt-8 md:pt-10 px-2 md:px-8">
        <SecondaryButton onClick={() => setCurrentStep(AppStep.SETUP)}>Back</SecondaryButton>
        <PrimaryButton 
          onClick={() => setCurrentStep(AppStep.STUDENTS)}
          disabled={rubric.parsedCriteria.length === 0}
        >
          Confirm <ChevronRight className="w-4 h-4 ml-2" />
        </PrimaryButton>
      </div>
    </div>
  );

  const renderStudents = () => (
    <div className="max-w-4xl mx-auto animate-enter z-10 relative px-4">
      <div className="text-center mb-10 md:mb-16">
        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Student Work</h2>
        <p className="text-slate-500 mt-2 md:mt-3 text-lg font-medium">Batch upload submissions.</p>
      </div>

      <GlassCard className="p-6 md:p-12 flex flex-col items-center !rounded-3xl md:!rounded-[3rem] shadow-2xl shadow-sky-900/5">
         <div className="w-full h-32 md:h-48 border-2 border-dashed border-slate-300 rounded-2xl md:rounded-[2rem] bg-white/20 hover:bg-white/40 hover:border-sky-400 transition-all duration-500 relative flex flex-col items-center justify-center group cursor-pointer backdrop-blur-sm">
            <input 
              type="file" 
              multiple
              accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
              onChange={handleStudentUpload}
            />
            <div className="flex flex-col items-center gap-3 md:gap-4 text-slate-400 group-hover:text-sky-600 transition-colors">
                <div className="p-3 md:p-4 bg-white/50 backdrop-blur-sm rounded-xl md:rounded-2xl shadow-sm">
                    <Upload className="w-5 h-5 md:w-6 md:h-6" />
                </div>
                <span className="text-sm md:text-base font-bold">Drop files here</span>
            </div>
         </div>

         {students.length > 0 && (
            <div className="w-full mt-8 md:mt-10 space-y-3">
                <div className="px-4 mb-2 text-xs font-bold text-slate-400 uppercase tracking-widest">Queue</div>
                {students.map((s) => (
                    <div key={s.id} className="flex items-center justify-between p-3 md:p-4 bg-white/30 backdrop-blur-sm rounded-2xl border border-white/40 shadow-sm">
                        <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                            <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-white/50 backdrop-blur-sm flex items-center justify-center text-slate-500 shadow-sm shrink-0">
                                <FileText className="w-4 h-4 md:w-5 md:h-5" />
                            </div>
                            <span className="text-xs md:text-sm font-bold text-slate-700 truncate">{s.file.name}</span>
                        </div>
                        <button onClick={() => setStudents(prev => prev.filter(p => p.id !== s.id))} className="w-8 h-8 rounded-full hover:bg-red-400/20 flex items-center justify-center text-slate-300 hover:text-red-500 transition-all shrink-0">
                            ×
                        </button>
                    </div>
                ))}
            </div>
         )}
      </GlassCard>

      <div className="flex justify-between items-center pt-8 md:pt-10 px-2 md:px-8">
        <SecondaryButton onClick={() => setCurrentStep(AppStep.RUBRIC)}>Back</SecondaryButton>
        <PrimaryButton 
          onClick={startGrading}
          disabled={students.length === 0}
        >
          Begin Grading
        </PrimaryButton>
      </div>
    </div>
  );

  const renderResults = () => {
    if (selectedResultId) {
       const result = students.find(s => s.id === selectedResultId)?.result;
       if (!result) return null;

       return (
         <div className="max-w-7xl mx-auto animate-enter z-10 relative pb-20 px-4">
            <div className="flex items-center gap-4 md:gap-6 mb-8 md:mb-10">
                <button 
                    onClick={() => setSelectedResultId(null)}
                    className="w-10 h-10 md:w-12 md:h-12 rounded-full glass-liquid flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors"
                >
                    <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
                </button>
                <h2 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight truncate">{result.studentName}</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                {/* Left Panel: Summary */}
                <div className="lg:col-span-4 space-y-6 md:space-y-8">
                    <GlassCard className="p-8 md:p-10 text-center !rounded-3xl md:!rounded-[3rem] bg-white/30">
                        <div className="inline-flex flex-col items-center justify-center w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/60 backdrop-blur-xl shadow-2xl shadow-sky-100/50 mb-6 border border-white/50">
                             <span className="text-5xl md:text-6xl font-light text-slate-900 tracking-tighter">{result.totalScore}</span>
                             <span className="text-xs md:text-sm text-slate-400 font-bold uppercase mt-1">/ {result.maxTotalScore} Total</span>
                        </div>
                        
                        <div className="mt-6 md:mt-8 pt-6 md:pt-8 border-t border-slate-200/50 text-left">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Key Action</h4>
                            <p className="text-slate-700 leading-relaxed font-medium text-sm md:text-base">"{result.feedback.actionableStep}"</p>
                        </div>
                    </GlassCard>
                    
                    <GlassCard className="p-6 md:p-8 !rounded-[2.5rem] bg-white/20">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Feedback</h4>
                        <div className="space-y-6">
                             <div>
                                 <div className="flex items-center gap-2 mb-2 text-slate-800 font-bold">
                                     <CheckCircle className="w-4 h-4 text-emerald-500" /> Strengths
                                 </div>
                                 {result.feedback.strengths.slice(0, 2).map((s, i) => (
                                     <p key={i} className="text-sm text-slate-600 pl-6 leading-relaxed mb-2">{s}</p>
                                 ))}
                             </div>
                             <div>
                                 <div className="flex items-center gap-2 mb-2 text-slate-800 font-bold">
                                     <TrendingUp className="w-4 h-4 text-amber-500" /> Improvements
                                 </div>
                                 {result.feedback.improvements.slice(0, 2).map((s, i) => (
                                     <p key={i} className="text-sm text-slate-600 pl-6 leading-relaxed mb-2">{s}</p>
                                 ))}
                             </div>
                        </div>
                    </GlassCard>
                </div>

                {/* Right Panel: Criteria Stream */}
                <div className="lg:col-span-8 space-y-4 md:space-y-6">
                    {result.criterionResults.map((crit, idx) => (
                        <GlassCard key={idx} className="p-6 md:p-8 !rounded-3xl md:!rounded-[2.5rem] bg-white/30 hover:bg-white/40 transition-colors">
                            <div className="flex justify-between items-start mb-4 md:mb-6">
                                <h3 className="text-lg md:text-xl font-bold text-slate-800">{crit.criterionName}</h3>
                                <div className="bg-white/60 backdrop-blur-sm px-3 py-1.5 md:px-4 md:py-2 rounded-2xl shadow-sm border border-white/40 shrink-0 ml-4">
                                    <span className="text-lg md:text-xl font-bold text-slate-800">{crit.score}</span>
                                    <span className="text-xs text-slate-400 font-bold uppercase ml-1">/ {crit.maxScore}</span>
                                </div>
                            </div>
                            
                            {/* Minimal Progress Bar */}
                            <div className="h-1.5 w-full bg-slate-200/50 rounded-full mb-4 md:mb-6">
                                <div 
                                    className="h-full bg-slate-800 rounded-full"
                                    style={{ width: `${(crit.score / crit.maxScore) * 100}%` }}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-4 rounded-2xl bg-white/40 border border-white/50">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Evidence & Reasoning</span>
                                    <p className="text-slate-700 leading-relaxed text-sm md:text-base">{crit.reasoning}</p>
                                </div>
                                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100/50">
                                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest block mb-2">Improvement Tip</span>
                                    <p className="text-indigo-900 leading-relaxed text-sm md:text-base">{crit.improvementTip}</p>
                                </div>
                            </div>
                        </GlassCard>
                    ))}
                </div>
            </div>
         </div>
       );
    }

    return (
        <div className="max-w-5xl mx-auto animate-enter z-10 relative px-4 md:px-8">
            <div className="text-center mb-10 md:mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Grading Complete</h2>
                <p className="text-slate-500 mt-2 md:mt-3 text-lg font-medium">Review feedback or export results.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {students.map((student) => (
                    <GlassCard 
                        key={student.id} 
                        onClick={() => student.result && setSelectedResultId(student.id)}
                        className={`p-6 md:p-8 flex flex-col items-start gap-4 cursor-pointer hover:scale-[1.02] hover:bg-white/50 transition-all ${student.status === 'completed' ? 'border-emerald-500/20' : ''}`}
                    >
                        <div className="w-full flex justify-between items-start">
                             <div className="w-12 h-12 rounded-2xl bg-white/60 flex items-center justify-center shadow-sm">
                                 <FileText className="w-6 h-6 text-slate-600" />
                             </div>
                             {student.status === 'completed' ? (
                                 <div className="px-3 py-1 bg-emerald-100/50 text-emerald-700 rounded-full text-xs font-bold flex items-center gap-1">
                                     <CheckCircle className="w-3 h-3" /> Done
                                 </div>
                             ) : student.status === 'grading' ? (
                                 <div className="px-3 py-1 bg-sky-100/50 text-sky-700 rounded-full text-xs font-bold flex items-center gap-1">
                                     <Loader2 className="w-3 h-3 animate-spin" /> Grading
                                 </div>
                             ) : (
                                 <div className="px-3 py-1 bg-slate-100/50 text-slate-500 rounded-full text-xs font-bold">Pending</div>
                             )}
                        </div>
                        
                        <div>
                             <h3 className="font-bold text-slate-800 text-lg line-clamp-1">{student.result?.studentName || "Student File"}</h3>
                             <p className="text-slate-500 text-sm font-medium line-clamp-1">{student.file.name}</p>
                        </div>

                        {student.result && (
                            <div className="w-full pt-4 mt-auto border-t border-slate-200/50 flex justify-between items-end">
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Score</div>
                                <div className="text-2xl font-bold text-slate-800">{student.result.totalScore}<span className="text-sm text-slate-400 font-normal">/{student.result.maxTotalScore}</span></div>
                            </div>
                        )}
                    </GlassCard>
                ))}
            </div>

            <div className="flex justify-center mt-12 gap-4">
                 <PrimaryButton onClick={exportCSV} disabled={!students.some(s => s.status === 'completed')}>
                    <Download className="w-4 h-4" /> Export CSV
                 </PrimaryButton>
            </div>
        </div>
    );
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f8fafc] text-slate-900 selection:bg-sky-200 selection:text-sky-900">
      
      {/* --- Ambient Background --- */}
      <div className="fixed inset-0 z-0 pointer-events-none">
         <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-sky-200/30 rounded-full blur-[120px] animate-blob" />
         <div className="absolute top-[20%] right-[-10%] w-[40vw] h-[40vw] bg-indigo-200/30 rounded-full blur-[100px] animate-blob" style={{ animationDelay: '2s' }} />
         <div className="absolute bottom-[-10%] left-[20%] w-[35vw] h-[35vw] bg-pink-200/30 rounded-full blur-[100px] animate-blob" style={{ animationDelay: '4s' }} />
      </div>

      {/* --- Navbar --- */}
      <nav className="relative z-50 px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
        <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => setCurrentStep(AppStep.LANDING)}
        >
          <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-indigo-500 rounded-xl shadow-lg shadow-sky-500/20 flex items-center justify-center text-white transform group-hover:rotate-12 transition-transform duration-500">
             <Scale className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            Grading<span className="text-sky-600">Assistant</span>
          </span>
        </div>
        {currentStep !== AppStep.LANDING && (
            <div className="hidden md:block">
                 <button 
                    onClick={() => setCurrentStep(AppStep.LANDING)}
                    className="text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                 >
                    Exit Session
                 </button>
            </div>
        )}
      </nav>

      {/* --- Main Content --- */}
      <main className="relative z-40 pb-20">
        {currentStep !== AppStep.LANDING && <StepIndicator currentStep={currentStep === AppStep.RESULTS ? 3 : currentStep - 1} />}
        
        {currentStep === AppStep.LANDING && renderLanding()}
        {currentStep === AppStep.SETUP && renderSetup()}
        {currentStep === AppStep.RUBRIC && renderRubric()}
        {currentStep === AppStep.STUDENTS && renderStudents()}
        {currentStep === AppStep.RESULTS && renderResults()}
      </main>

    </div>
  );
};

export default App;