
import React, { useState, useEffect, useMemo } from 'react';
import { SOPType, SOPData, SOPStep } from './types';
import { generateSOP, validateApiKey } from './services/geminiService';
import Flowchart from './components/Flowchart';
import MatrixView from './components/MatrixView';
import * as XLSX from 'xlsx';
import { 
  BuildingLibraryIcon, 
  BriefcaseIcon, 
  SparklesIcon, 
  DocumentTextIcon,
  PrinterIcon,
  InformationCircleIcon,
  ArrowPathIcon,
  ExclamationCircleIcon,
  TableCellsIcon,
  QueueListIcon,
  ArrowDownTrayIcon,
  BookmarkSquareIcon,
  TrashIcon,
  FolderIcon,
  ArrowLeftOnRectangleIcon,
  PencilSquareIcon,
  ArrowsRightLeftIcon,
  IdentificationIcon,
  TagIcon,
  CpuChipIcon,
  KeyIcon,
  CheckBadgeIcon,
  BookOpenIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const LOCAL_STORAGE_KEY = 'saved_sop_builder_data';
const STORAGE_LIMIT_BYTES = 4.5 * 1024 * 1024;

interface SavedSOP extends SOPData {
  savedId: string;
  savedAt: string;
}

const App: React.FC = () => {
  const [description, setDescription] = useState('');
  const [contextField1, setContextField1] = useState(''); // Nama Instansi / Perusahaan
  const [contextField2, setContextField2] = useState(''); // Unit Kerja / Sektor Usaha
  const [sopType, setSopType] = useState<SOPType>(SOPType.GOVERNMENT);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SOPData | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'flow' | 'matrix'>('list');
  const [savedItems, setSavedItems] = useState<SavedSOP[]>([]);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [storageUsagePercent, setStorageUsagePercent] = useState(0);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [tempApiKey, setTempApiKey] = useState<string | null>(null);
  const [showApiKeySuccess, setShowApiKeySuccess] = useState(false);
  const [isValidatingKey, setIsValidatingKey] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  const calculateStorageUsage = () => {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        total += (key.length + (localStorage.getItem(key) || '').length) * 2;
      }
    }
    const percent = (total / STORAGE_LIMIT_BYTES) * 100;
    setStorageUsagePercent(Math.min(percent, 100));
  };

  useEffect(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      try {
        setSavedItems(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse saved SOPs", e);
      }
    }
    calculateStorageUsage();
  }, []);

  const isStorageTight = useMemo(() => storageUsagePercent > 80, [storageUsagePercent]);
  const isStorageFull = useMemo(() => storageUsagePercent > 95, [storageUsagePercent]);


  const startGeneration = async (key: string) => {
    setIsLoading(true);
    setLoadingProgress(5);
    setLoadingStatus('Menginisialisasi AI Engine...');
    setError(null);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 95) return prev;
        if (prev < 30) {
          setLoadingStatus('Menganalisis deskripsi proses bisnis...');
          return prev + 2;
        }
        if (prev < 60) {
          setLoadingStatus('Menentukan pelaksana dan tanggung jawab...');
          return prev + 1;
        }
        setLoadingStatus('Menyusun rincian langkah dan mutu baku...');
        return prev + 0.5;
      });
    }, 200);

    try {
      const data = await generateSOP(key, description, sopType, contextField1, contextField2);
      clearInterval(progressInterval);
      setLoadingProgress(100);
      setLoadingStatus('Finalisasi SOP...');
      
      // Save key if it works and was temporary
      if (tempApiKey || !localStorage.getItem('gemini_api_key')) {
        localStorage.setItem('gemini_api_key', key);
      }
      
      setTimeout(() => {
        setResult(data);
        setActiveTab('list'); 
        setIsLoading(false);
        setLoadingProgress(0);
        setShowApiKeyModal(false);
      }, 600);
    } catch (err: any) {
      clearInterval(progressInterval);
      console.error("Generation failed:", err);
      let errorMessage = "Gagal menggenerate SOP. Silakan periksa koneksi internet.";
      
      if (err.message?.includes('401') || err.message?.includes('API key not valid')) {
        errorMessage = "API Key tidak valid. Silakan periksa kembali key Anda.";
        localStorage.removeItem('gemini_api_key'); // Remove invalid key
        setShowApiKeyModal(true); // Re-prompt
      } else if (err.message?.includes('429')) {
        errorMessage = "Terlalu banyak request (Rate Limit). Silakan coba beberapa saat lagi.";
      } else if (err.message?.includes('500')) {
        errorMessage = "Terjadi kesalahan pada server AI (Internal Server Error).";
      }

      setError(errorMessage);
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      startGeneration(storedKey);
    } else {
      setShowApiKeyModal(true);
    }
  };

  const handleApiKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;
    
    setIsValidatingKey(true);
    try {
      await validateApiKey(apiKeyInput);
      
      // Validation Success
      setIsValidatingKey(false);
      setShowApiKeySuccess(true);
      setTempApiKey(apiKeyInput);
      localStorage.setItem('gemini_api_key', apiKeyInput);
      
      // Delay slightly to show success, then proceed
      setTimeout(() => {
        setShowApiKeySuccess(false);
        setShowApiKeyModal(false);
        startGeneration(apiKeyInput);
      }, 1500);

    } catch (error: any) {
      setIsValidatingKey(false);
      let msg = "API Key tidak valid atau terjadi kesalahan koneksi.";
      if (error.toString().includes('401') || error.toString().includes('API key not valid')) {
        msg = "API Key Anda Tidak Valid. Harap periksa kembali.";
      }
      alert(msg);
    }
  };



  const handleUpdateTitle = (val: string) => {
    if (result) setResult({ ...result, title: val });
  };

  const handleUpdateObjective = (val: string) => {
    if (result) setResult({ ...result, objective: val });
  };

  const handleUpdateStep = (stepId: string, updates: Partial<SOPStep>) => {
    if (!result) return;
    const newSteps = result.steps.map(s => s.id === stepId ? { ...s, ...updates } : s);
    setResult({ ...result, steps: newSteps });
  };

  const handleSave = () => {
    if (!result) return;
    if (isStorageFull) {
      alert("Penyimpanan penuh! Harap hapus beberapa SOP lama.");
      return;
    }

    const newSave: SavedSOP = {
      ...result,
      savedId: crypto.randomUUID(),
      savedAt: new Date().toISOString()
    };

    const updated = [newSave, ...savedItems];
    setSavedItems(updated);
    
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      calculateStorageUsage();
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 3000);
    } catch (e) {
      setError("Gagal menyimpan ke penyimpanan lokal.");
    }
  };

  const handleDeleteSaved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Hapus SOP ini?")) return;
    const updated = savedItems.filter(item => item.savedId !== id);
    setSavedItems(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    calculateStorageUsage();
  };

  const handleLoadSaved = (item: SavedSOP) => {
    setResult(item);
    setActiveTab('list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    if (!result) return;
    const actorsCount = result.actors.length;
    const totalCols = 6 + actorsCount;

    const headerRow1 = ["No", "Uraian Prosedur / Kegiatan", "Pelaksana", ...Array(actorsCount - 1).fill(""), "Mutu Baku", "", "", "Keterangan"];
    const headerRow2 = ["", "", ...result.actors, "Persyaratan / Kelengkapan", "Waktu Penyelesaian", "Output", ""];
    
    const dataRows = result.steps.map(step => [
      step.stepNumber,
      step.activity,
      ...result.actors.map(actor => step.responsible === actor ? (step.isDecision ? "◇" : "■") : ""),
      step.requirements,
      step.duration,
      step.output,
      step.description
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([
      [`SOP: ${result.title}`],
      [`Tujuan: ${result.objective}`],
      [],
      headerRow1,
      headerRow2,
      ...dataRows
    ]);

    const merges = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
      { s: { r: 3, c: 0 }, e: { r: 4, c: 0 } },
      { s: { r: 3, c: 1 }, e: { r: 4, c: 1 } },
      { s: { r: 3, c: 2 }, e: { r: 3, c: 2 + actorsCount - 1 } },
      { s: { r: 3, c: 2 + actorsCount }, e: { r: 3, c: 2 + actorsCount + 2 } },
      { s: { r: 3, c: totalCols - 1 }, e: { r: 4, c: totalCols - 1 } },
    ];
    worksheet['!merges'] = merges;
    worksheet['!cols'] = [{ wch: 5 }, { wch: 45 }, ...Array(actorsCount).fill({ wch: 15 }), { wch: 30 }, { wch: 15 }, { wch: 20 }, { wch: 30 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "SOP Matrix");
    XLSX.writeFile(workbook, `SOP_${result.title.replace(/\s+/g, '_')}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 selection:bg-blue-100 selection:text-blue-900 print:bg-white print:pb-0">
      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-lg w-full mx-4 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
             <div className="mb-6 flex justify-center">
               <div className="bg-blue-50 p-4 rounded-full">
                 <KeyIcon className="w-10 h-10 text-blue-600" />
               </div>
             </div>
             <h3 className="text-2xl font-black text-slate-900 text-center mb-2">Masukkan Gemini API Key</h3>
             <p className="text-slate-500 text-center mb-8 px-4 font-medium">
               Untuk menggunakan generator ini, Anda memerlukan API Key dari Google Gemini. 
               Key akan disimpan secara lokal di browser Anda.
             </p>

             <form onSubmit={handleApiKeySubmit}>
               <div className="mb-6">
                 <label className="block text-xs font-black text-slate-700 uppercase tracking-widest mb-2 ml-1">Gemini API Key</label>
                 <input 
                   type="password" 
                   value={apiKeyInput}
                   onChange={(e) => setApiKeyInput(e.target.value)}
                   className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                   placeholder="AIzaSy..."
                   autoFocus
                   required
                 />
                 <div className="flex items-center justify-between mt-3 mb-6">
                   <p className="text-xs text-slate-400 font-medium ml-1">
                     Belum punya key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Dapatkan disini</a>
                   </p>
                   <button 
                     type="button"
                     onClick={() => setShowTutorial(true)}
                     className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-600 font-bold bg-slate-100 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                   >
                     <BookOpenIcon className="w-3.5 h-3.5" />
                     Cara Mendapatkan Key?
                   </button>
                 </div>
               </div>
               

               <div className="flex gap-3">
                 <button 
                  type="button" 
                  onClick={() => { setShowApiKeyModal(false); setIsLoading(false); }}
                  className="flex-1 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-50 transition-colors"
                  disabled={isValidatingKey}
                 >
                   Batal
                 </button>
                 <button 
                  type="submit" 
                  disabled={!apiKeyInput.trim() || isValidatingKey || showApiKeySuccess}
                  className={`flex-1 py-4 rounded-2xl font-black shadow-lg transition-all flex justify-center items-center gap-2 ${showApiKeySuccess ? 'bg-emerald-500 text-white' : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]'} disabled:opacity-70 disabled:scale-100`}
                 >
                   {isValidatingKey ? (
                     <>
                       <ArrowPathIcon className="w-5 h-5 animate-spin" />
                       Memvalidasi...
                     </>
                   ) : showApiKeySuccess ? (
                     <>
                       <CheckBadgeIcon className="w-5 h-5" />
                       Terverifikasi!
                     </>
                   ) : (
                     'Simpan & Lanjutkan'
                   )}
                 </button>
               </div>
             </form>
           </div>
        </div>
      )}

      {/* API Key Tutorial Modal */}
      {showTutorial && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl max-w-2xl w-full relative overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <BookOpenIcon className="w-5 h-5 text-blue-600" />
                Panduan Mendapatkan Gemini API Key
              </h3>
              <button 
                onClick={() => setShowTutorial(false)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar">
              <div className="space-y-8">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black shrink-0">1</div>
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Persiapkan Akun Google</h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Pastikan Anda login menggunakan akun Google pribadi (Gmail). 
                      <br/>
                      <span className="text-amber-600 text-xs font-bold bg-amber-50 px-2 py-1 rounded mt-1 inline-block">
                        Penting: Usia di profil akun Google harus 18 tahun ke atas.
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black shrink-0">2</div>
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Buka Google AI Studio</h4>
                    <p className="text-sm text-slate-600 leading-relaxed mb-2">
                       Kunjungi halaman pembuatan API Key di link berikut:
                    </p>
                    <a 
                      href="https://aistudio.google.com/app/apikey" 
                      target="_blank" 
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-blue-600 font-bold bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-colors text-xs"
                    >
                      https://aistudio.google.com/app/apikey
                    </a>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black shrink-0">3</div>
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Buat API Key Baru</h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Klik tombol sebelah kanan atas bertuliskan <strong>"Create API key"</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black shrink-0">4</div>
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Pilih Project</h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Jendela popup akan muncul. Isikan nama bebas pada "Name Your Key" misalnya : SOP Logistik. Kemudian pada "Choose an Imported Project. Pilih opsi: <br/>
                      <strong>"Create Project"</strong> dan beri nama sesuai yang Anda inginkan.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black shrink-0">5</div>
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2">Salin & Tempel</h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Tunggu sebentar hingga proses selesai. Kode API Key akan muncul (diawali huruf <code>AIza...</code>).
                      <br/>
                      Klik tombol <strong>Copy</strong> dan tempelkan ke kolom input di aplikasi ini.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={() => setShowTutorial(false)}
                className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay with Progress Bar */}
      {isLoading && !showApiKeyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl max-w-md w-full mx-4 text-center border border-white/20">
            <div className="mb-8 relative flex justify-center">
              <div className="absolute inset-0 bg-blue-100 rounded-full scale-150 blur-3xl opacity-30 animate-pulse"></div>
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-6 rounded-3xl shadow-xl relative animate-bounce">
                <CpuChipIcon className="w-12 h-12 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">AI Sedang Bekerja</h3>
            <p className="text-slate-500 font-medium mb-8 h-6">{loadingStatus}</p>
            
            <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden mb-3 border border-slate-200">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400 transition-all duration-500 ease-out"
                style={{ width: `${loadingProgress}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center px-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Progress</span>
              <span className="text-sm font-black text-blue-600">{Math.round(loadingProgress)}%</span>
            </div>
          </div>
        </div>
      )}

      {showSaveSuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <BookmarkSquareIcon className="w-5 h-5" />
          <span className="font-bold text-sm">SOP berhasil disimpan!</span>
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 print:hidden">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setResult(null)}>
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-lg shadow-md">
              <SparklesIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
              SOP Builder <span className="text-blue-600">AI</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {result && (
              <button onClick={() => { setResult(null); setError(null); }} className="text-sm px-4 py-2 rounded-full border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300 font-semibold transition-all flex items-center gap-2">
                <ArrowLeftOnRectangleIcon className="w-4 h-4" /> Kembali
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8 print:mt-0 print:px-0 print:max-w-full">
        {!result ? (
          <div className="max-w-6xl mx-auto py-12">
            <div className="text-center mb-12">
              <h2 className="text-5xl font-black text-slate-900 mb-4 tracking-tight leading-tight">Bangun SOP Profesional Dalam Sekejap</h2>
              <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-medium">Asisten cerdas untuk menyusun tata kelola organisasi yang transparan dan efisien.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[2.5rem] shadow-2xl border border-slate-100 h-full">
                  {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl flex items-center gap-3 text-sm font-bold animate-in slide-in-from-top-2">
                      <ExclamationCircleIcon className="w-5 h-5" /> {error}
                    </div>
                  )}
                  <div className="mb-10">
                    <label className="block text-sm font-black text-slate-800 mb-5 uppercase tracking-widest flex items-center gap-2">
                      <InformationCircleIcon className="w-4 h-4 text-blue-500" /> Kategori SOP
                    </label>
                    <div className="grid grid-cols-2 gap-5">
                      <button type="button" onClick={() => setSopType(SOPType.GOVERNMENT)} className={`flex flex-col items-center gap-3 p-6 rounded-3xl border-2 transition-all duration-300 ${sopType === SOPType.GOVERNMENT ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'}`}>
                        <BuildingLibraryIcon className="w-12 h-12" />
                        <span className="font-black text-base uppercase">Pemerintahan</span>
                      </button>
                      <button type="button" onClick={() => setSopType(SOPType.CORPORATE)} className={`flex flex-col items-center gap-3 p-6 rounded-3xl border-2 transition-all duration-300 ${sopType === SOPType.CORPORATE ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'}`}>
                        <BriefcaseIcon className="w-12 h-12" />
                        <span className="font-black text-base uppercase">Perusahaan</span>
                      </button>
                    </div>
                  </div>

                  {/* Dynamic Context Inputs */}
                  <div className="mb-10 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-500">
                    <div>
                      <label className="block text-[11px] font-black text-slate-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                        <IdentificationIcon className="w-4 h-4 text-blue-500" />
                        {sopType === SOPType.GOVERNMENT ? 'Nama OPD/SKPD' : 'Nama Perusahaan'}
                      </label>
                      <input 
                        type="text" 
                        value={contextField1}
                        onChange={(e) => setContextField1(e.target.value)}
                        placeholder={sopType === SOPType.GOVERNMENT ? "Contoh: Dinas Kesehatan" : "Contoh: PT Mencari Cinta Sejati"}
                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-4 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all font-bold text-slate-800"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-black text-slate-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                        <TagIcon className="w-4 h-4 text-blue-500" />
                        {sopType === SOPType.GOVERNMENT ? 'Bagian/Bidang/Seksi' : 'Sektor Usaha'}
                      </label>
                      <input 
                        type="text" 
                        value={contextField2}
                        onChange={(e) => setContextField2(e.target.value)}
                        placeholder={sopType === SOPType.GOVERNMENT ? "Contoh: Bagian Keuangan" : "Contoh: Manufaktur / Retail"}
                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-4 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all font-bold text-slate-800"
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-10">
                    <label className="block text-sm font-black text-slate-800 mb-5 uppercase tracking-widest">Deskripsi Proses Bisnis</label>
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Gambarkan alur yang ingin dibuat secara detail..." className="w-full h-48 p-6 rounded-3xl bg-slate-50 border border-slate-200 outline-none transition-all resize-none text-slate-800 font-medium" required />
                  </div>
                  <button type="submit" disabled={isLoading} className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black text-lg flex items-center justify-center gap-4 hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl">
                    <SparklesIcon className="w-6 h-6" /> Generate SOP Sekarang
                  </button>
                </form>
              </div>
              <div className="lg:col-span-1">
                <div className="bg-slate-100/50 p-8 rounded-[2.5rem] border border-slate-200 h-full flex flex-col">
                  <div className="mb-8 p-5 bg-white rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Penyimpanan</h4>
                      <span className={`text-[10px] font-black ${isStorageTight ? 'text-amber-600' : 'text-slate-400'}`}>{Math.round(storageUsagePercent)}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${isStorageFull ? 'bg-red-500' : isStorageTight ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ width: `${storageUsagePercent}%` }}></div>
                    </div>
                  </div>
                  <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-8 flex items-center gap-2"><FolderIcon className="w-4 h-4" /> Koleksi SOP</h3>
                  <div className="flex-1 space-y-4 overflow-y-auto max-h-[600px] custom-scrollbar">
                    {savedItems.map((item) => (
                      <div key={item.savedId} onClick={() => handleLoadSaved(item)} className="group bg-white p-5 rounded-3xl border border-slate-200 hover:border-blue-300 hover:shadow-xl cursor-pointer transition-all relative">
                        <div className="flex flex-col gap-2">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full w-fit uppercase ${item.type === SOPType.GOVERNMENT ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>{item.type === SOPType.GOVERNMENT ? 'PEMERINTAHAN' : 'BISNIS'}</span>
                          <h4 className="font-black text-slate-800 text-sm leading-tight line-clamp-2">{item.title}</h4>
                        </div>
                        <button onClick={(e) => handleDeleteSaved(item.savedId, e)} className="absolute bottom-4 right-4 p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100"><TrashIcon className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="bg-white p-8 md:p-12 rounded-[3rem] shadow-2xl border border-slate-100 mb-8 relative ring-1 ring-slate-100 print:p-0 print:rounded-none print:shadow-none print:border-none print:ring-0 print:mb-0">
              <div className="relative z-10">
                <div className="max-w-full mb-12">
                  <div className="flex items-center gap-3 mb-4 print:hidden">
                    <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-sm ${result.type === SOPType.GOVERNMENT ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>{result.type === SOPType.GOVERNMENT ? 'Sektor Pemerintahan' : 'Sektor Bisnis'}</span>
                    <span className="flex items-center gap-1.5 text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
                      <PencilSquareIcon className="w-3.5 h-3.5" /> KLIK TEKS UNTUK EDIT
                    </span>
                  </div>
                  {/* Print-only Title Header */}
                  <div className="hidden print:block mb-8 text-center">
                    <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase">{result.title}</h1>
                    <p className="text-sm font-medium text-slate-600 italic">{result.objective}</p>
                  </div>
                  <input type="text" value={result.title} onChange={(e) => handleUpdateTitle(e.target.value)} className="w-full text-5xl font-black text-slate-900 tracking-tight leading-tight mb-6 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-4 focus:ring-blue-100/50 rounded-2xl transition-all outline-none p-2 -ml-2 border-none print:hidden" placeholder="Judul SOP" />
                  <textarea value={result.objective} onChange={(e) => handleUpdateObjective(e.target.value)} rows={2} className="w-full p-6 bg-slate-50 rounded-[2rem] border-l-8 border-blue-500 italic text-slate-600 leading-relaxed font-medium shadow-sm hover:bg-slate-100 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all resize-none border-none print:hidden" placeholder="Tujuan SOP..." />
                </div>

                <div className="flex flex-wrap gap-2 mb-10 print:hidden bg-slate-100/50 p-2 rounded-[1.5rem] w-fit border border-slate-100">
                  <button onClick={() => setActiveTab('list')} className={`px-8 py-3.5 rounded-2xl font-black transition-all text-sm flex items-center gap-2.5 ${activeTab === 'list' ? 'bg-white text-blue-600 shadow-xl ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}>
                    <QueueListIcon className="w-5 h-5" /> Rincian Tahap
                  </button>
                  <button onClick={() => setActiveTab('matrix')} className={`px-8 py-3.5 rounded-2xl font-black transition-all text-sm flex items-center gap-2.5 ${activeTab === 'matrix' ? 'bg-white text-blue-600 shadow-xl ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}>
                    <TableCellsIcon className="w-5 h-5" /> Matriks SOP
                  </button>
                  <button onClick={() => setActiveTab('flow')} className={`px-8 py-3.5 rounded-2xl font-black transition-all text-sm flex items-center gap-2.5 ${activeTab === 'flow' ? 'bg-white text-blue-600 shadow-xl ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}>
                    <SparklesIcon className="w-5 h-5" /> Alur Visual
                  </button>
                </div>

                {activeTab === 'list' ? (
                  <div className="space-y-10">
                    {result.steps.map((step, idx) => (
                      <div key={step.id} className="group relative pl-20 print:break-inside-avoid">
                        {idx !== result.steps.length - 1 && <div className="absolute left-9 top-14 bottom-0 w-1 bg-slate-100 group-hover:bg-blue-100 transition-colors rounded-full" />}
                        <div className={`absolute left-0 top-0 w-16 h-16 flex items-center justify-center rounded-2xl border-4 font-black text-2xl transition-all shadow-md group-hover:scale-110 ${step.isDecision ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-white border-slate-100 text-slate-300 group-hover:border-blue-400 group-hover:text-blue-600'}`}>{step.stepNumber}</div>
                        <div className={`bg-white rounded-[2rem] border-2 p-8 transition-all hover:shadow-2xl ${step.isDecision ? 'border-amber-200' : 'border-slate-100'}`}>
                          <div className="flex flex-wrap items-start justify-between gap-6 mb-6">
                            <div className="flex-1 min-w-[350px]">
                              <input type="text" value={step.activity} onChange={(e) => handleUpdateStep(step.id, { activity: e.target.value })} className="w-full text-2xl font-black text-slate-800 tracking-tight bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-100 rounded-lg p-1 -ml-1 outline-none border-none mb-2 print:hidden" placeholder="Nama Aktivitas" />
                              <div className="hidden print:block text-2xl font-black text-slate-800 tracking-tight mb-2">{step.activity}</div>
                              <div className="flex items-center gap-4 text-[10px] font-black uppercase text-slate-400">
                                <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1 rounded-full border border-slate-200 hover:bg-slate-100 transition-colors">
                                  <input 
                                    type="checkbox" 
                                    checked={step.isDecision || false} 
                                    onChange={(e) => handleUpdateStep(step.id, { isDecision: e.target.checked })}
                                    className="accent-amber-500 w-4 h-4"
                                  />
                                  <span>Titik Keputusan</span>
                                </label>
                                {step.isDecision && (
                                  <div className="flex items-center gap-2 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 text-amber-700">
                                    <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
                                    <span>Target Alur "TIDAK": Tahap #</span>
                                    <input 
                                      type="number" 
                                      value={step.decisionNoTarget || ''} 
                                      onChange={(e) => handleUpdateStep(step.id, { decisionNoTarget: parseInt(e.target.value) || undefined })}
                                      className="w-12 bg-white border border-amber-200 rounded text-center focus:ring-1 focus:ring-amber-500 outline-none print:hidden"
                                    />
                                    <span className="hidden print:inline font-bold ml-1">{step.decisionNoTarget}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 shrink-0">
                              <input type="text" value={step.duration} onChange={(e) => handleUpdateStep(step.id, { duration: e.target.value })} className="text-[11px] font-black text-slate-500 bg-slate-100 px-4 py-2 rounded-full uppercase tracking-widest border border-slate-200 outline-none w-32 text-center print:hidden" />
                              <div className="hidden print:block text-[11px] font-black text-slate-500 bg-slate-100 px-4 py-2 rounded-full uppercase tracking-widest border border-slate-200 w-32 text-center">{step.duration}</div>
                                <input 
                                type="text" 
                                value={step.responsible} 
                                onChange={(e) => handleUpdateStep(step.id, { responsible: e.target.value })} 
                                className="text-[11px] font-black text-slate-500 bg-slate-100 px-4 py-2 rounded-full uppercase tracking-widest border border-slate-200 outline-none w-48 text-center focus:ring-2 focus:ring-blue-100 focus:bg-white transition-all print:hidden" 
                                placeholder="Pelaksana"
                              />
                              <div className="hidden print:block text-[11px] font-black text-slate-500 bg-slate-100 px-4 py-2 rounded-full uppercase tracking-widest border border-slate-200 w-48 text-center">{step.responsible}</div>
                            </div>
                          </div>
                          <textarea value={step.description} onChange={(e) => handleUpdateStep(step.id, { description: e.target.value })} rows={2} className="w-full text-slate-600 leading-relaxed text-base font-medium mb-8 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-100 rounded-xl outline-none p-2 -ml-2 transition-all resize-none border-none print:hidden" placeholder="Deskripsi..." />
                          <div className="hidden print:block w-full text-slate-600 leading-relaxed text-base font-medium mb-8 p-2 -ml-2 whitespace-pre-wrap">{step.description}</div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex items-start gap-4 p-5 bg-slate-50/50 rounded-2xl border border-slate-100 group-hover:bg-white transition-all">
                              <div className="p-2 bg-amber-100 rounded-xl shrink-0"><InformationCircleIcon className="w-5 h-5 text-amber-600" /></div>
                              <div className="flex-1">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-1">Persyaratan</span>
                                <input type="text" value={step.requirements} onChange={(e) => handleUpdateStep(step.id, { requirements: e.target.value })} className="w-full text-sm font-bold text-slate-700 bg-transparent focus:bg-white outline-none rounded-md p-1 -ml-1 print:hidden" />
                                <div className="hidden print:block w-full text-sm font-bold text-slate-700 p-1 -ml-1">{step.requirements}</div>
                              </div>
                            </div>
                            <div className="flex items-start gap-4 p-5 bg-slate-50/50 rounded-2xl border border-slate-100 group-hover:bg-white transition-all">
                              <div className="p-2 bg-blue-100 rounded-xl shrink-0"><DocumentTextIcon className="w-5 h-5 text-blue-600" /></div>
                              <div className="flex-1">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-1">Output</span>
                                <input type="text" value={step.output} onChange={(e) => handleUpdateStep(step.id, { output: e.target.value })} className="w-full text-sm font-bold text-slate-700 bg-transparent focus:bg-white outline-none rounded-md p-1 -ml-1 print:hidden" />
                                <div className="hidden print:block w-full text-sm font-bold text-slate-700 p-1 -ml-1">{step.output}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activeTab === 'matrix' ? (
                  <div className="space-y-6">
                    <div className="flex justify-end print:hidden">
                      <button 
                        onClick={handleExportExcel}
                        className="flex items-center gap-3 bg-emerald-600 text-white px-6 py-3 rounded-2xl text-sm font-black hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 active:scale-95"
                      >
                        <ArrowDownTrayIcon className="w-5 h-5" />
                        Export ke Excel
                      </button>
                    </div>
                    <MatrixView data={result} onUpdateStep={handleUpdateStep} />
                  </div>
                ) : <Flowchart steps={result.steps} />}
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-6 print:hidden mb-20">
              <button onClick={handleSave} className={`text-white px-12 py-5 rounded-[2rem] font-black text-sm flex items-center gap-3 shadow-2xl transition-all transform hover:scale-105 active:scale-95 ${isStorageFull ? 'bg-slate-400' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                <BookmarkSquareIcon className="w-6 h-6" /> Simpan Hasil Edit
              </button>
              <button onClick={handlePrint} className="bg-slate-900 text-white px-12 py-5 rounded-[2rem] font-black text-sm flex items-center gap-3 shadow-2xl transition-all transform hover:scale-105 active:scale-95">
                <PrinterIcon className="w-6 h-6" /> Cetak Dokumen
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
