/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Upload, 
  Download, 
  Sparkles, 
  Loader2,
  CheckCircle2,
  Archive,
  X,
  Plus,
  Zap,
  Cpu,
  ShieldCheck,
  HardDrive,
  Info,
  AlertTriangle,
  RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';

// Neural Core Interface (Internal Intelligence)
// We use the environment key provided by the platform.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

interface ImageFile {
  id: string;
  name: string;
  original: string;
  processed: string | null;
  status: 'pending' | 'processing' | 'done' | 'error';
  progress: number;
}

export default function App() {
  const [files, setFiles] = useState<ImageFile[]>([]);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const validFiles = Array.from(newFiles).filter(f => f.type.startsWith('image/'));
    
    if (files.length + validFiles.length > 50) {
      alert('Максимальное количество файлов - 50');
      return;
    }

    validFiles.forEach(file => {
      const reader = new FileReader();
      const id = Math.random().toString(36).substr(2, 9);
      reader.onload = (e) => {
        setFiles(prev => [...prev, {
          id,
          name: file.name,
          original: e.target?.result as string,
          processed: null,
          status: 'pending',
          progress: 0
        }]);
      };
      reader.readAsDataURL(file);
    });
  }, [files]);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = () => {
    setDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files) {
      addFiles(e.dataTransfer.files);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files);
    }
  };

  const processSingleImage = async (file: ImageFile) => {
    setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'processing', progress: 10 } : f));

    try {
      const base64Data = file.original.split(',')[1];
      const mimeType = file.original.split(';')[0].split(':')[1];

      // Neural Core Rescaling to ensure stability in free tier
      // (High resolution often triggers safety or quota blocks)
      const resizeImage = async (base64: string): Promise<string> => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1280;
            const MAX_HEIGHT = 1280;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL(mimeType, 0.9).split(',')[1]);
          };
          img.src = `data:${mimeType};base64,${base64}`;
        });
      };

      const optimizedBase64 = await resizeImage(base64Data);

      /**
       * STABLE NEURAL RESTORATION CORE (gemini-2.5-flash-image)
       * Optimized for stable batch processing and industrial clarity.
       */
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { data: optimizedBase64, mimeType: mimeType } },
            { text: `Task: ULTIMATE WATERMARK REMOVAL.
Role: Professional Industrial Photo Restoration Expert.
Target: Remove ALL orange/blue "MAKC" watermarks and branding overlays.

INSTRUCTIONS:
1. Identify all semi-transparent and opaque overlays containing "MAKC" text and patterns.
2. Inpaint the regions by synthesizing pixels from surrounding machinery textures.
3. PRESERVE ORIGINALITY: Maintain the sharp lines of the engine block, metallic pipes, and wooden pallets.
4. QUALITY: Ensure zero blur in reconstructed areas. Output must look like a clean original photo.

Output: High-fidelity image ONLY. No other content.` },
          ],
        }
      });

      let foundImage = false;
      const candidates = response.candidates;
      
      if (candidates && candidates[0]?.content?.parts) {
        for (const part of candidates[0].content.parts) {
          if (part.inlineData) {
            setFiles(prev => prev.map(f => f.id === file.id ? { 
              ...f, 
              status: 'done', 
              processed: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
              progress: 100 
            } : f));
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
          throw new Error('ИИ не вернул изображение. Попробуйте еще раз.');
      }

    } catch (err: any) {
      console.error('Neural Engine Error:', err);
      setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'error' } : f));
      
      if (err.message?.includes('permission denied')) {
        setGlobalError('Доступ к этой модели ИИ ограничен. Убедитесь, что ваш API-ключ активен.');
      } else {
        setGlobalError(err.message || 'Произошла ошибка при обработке.');
      }
    }
  };

  const processBatch = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending' || f.status === 'error');
    if (pendingFiles.length === 0) return;

    setIsProcessingAll(true);
    setGlobalError(null);
    
    // Process sequentially with significant delay to respect FREE TIER RPM (3-15 requests per minute typical)
    for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        
        // Safety delay: 8 seconds between starts for free tier stability
        if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 8500));
        }
        
        try {
            await processSingleImage(file);
        } catch (err: any) {
            const msg = err.message || "";
            if (msg.includes('429') || msg.includes('quota') || msg.includes('exhausted')) {
                setGlobalError('Лимит скорости ИИ превышен. Ожидаю 15 секунд для сброса...');
                await new Promise(resolve => setTimeout(resolve, 15000));
                i--; // Retry the same file
            } else {
                console.error("Non-quota error during batch:", err);
            }
        }
    }
    
    setIsProcessingAll(false);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const clearDone = () => {
    setFiles(prev => prev.filter(f => f.status !== 'done'));
  };

  const downloadZip = async () => {
    const processedFiles = files.filter(f => f.status === 'done' && f.processed);
    if (processedFiles.length === 0) return;

    const zip = new JSZip();
    processedFiles.forEach((file) => {
      const base64Data = file.processed!.split(',')[1];
      zip.file(`restored-${file.name}`, base64Data, { base64: true });
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a'); 
    link.href = url;
    link.download = `restored_batch_${new Date().getTime()}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#020617] font-sans text-slate-200 selection:bg-indigo-500/30">
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent shadow-[0_0_20px_rgba(79,70,229,0.3)]" />
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-indigo-500/10 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-blue-500/10 blur-[150px] rounded-full animate-pulse" />
      </div>

      <div className="relative max-w-7xl mx-auto p-4 md:p-10">
        {/* Pro Header */}
        <header className="flex flex-col md:flex-row items-center justify-between mb-12 gap-8 border-b border-white/5 pb-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-indigo-900 rounded-2xl flex items-center justify-center shadow-[0_0_50px_-5px_rgba(79,70,229,0.5)]">
              <Zap size={32} className="text-white fill-white/20" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                AI <span className="text-indigo-400">UNMARKER</span> <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30 text-indigo-400 align-middle">2.5 FLASH</span>
              </h1>
              <div className="flex items-center gap-4 mt-1">
                 <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
                   <ShieldCheck size={14} /> FREE & UNLIMITED
                 </span>
                 <span className="w-1 h-1 bg-slate-700 rounded-full" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Professional Machinery Restore</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 bg-indigo-500/5 border border-indigo-500/20 px-6 py-3 rounded-2xl">
               <Info size={16} className="text-indigo-400" />
               <p className="text-xs font-bold text-slate-400">
                  <span className="text-white">Доступ:</span> Свободный <span className="text-slate-700 mx-2">|</span> <span className="text-white">Облако:</span> Активно
               </p>
            </div>
            {globalError && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 px-6 py-2 bg-red-500/10 border border-red-500/20 rounded-xl"
              >
                <AlertTriangle size={14} className="text-red-400" />
                <p className="text-[10px] font-bold text-red-400 uppercase tracking-wider">{globalError}</p>
              </motion.div>
            )}
          </div>
        </header>

        <main>
          {files.length === 0 ? (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`relative h-[550px] rounded-[3.5rem] border border-white/10 transition-all duration-700 flex flex-col items-center justify-center cursor-pointer overflow-hidden group bg-white/[0.01] hover:bg-white/[0.03] ${
                dragActive ? 'border-indigo-500 ring-4 ring-indigo-500/10' : 'hover:border-white/20'
              }`}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.03)_0%,transparent_70%)]" />
              
              <div className="relative mb-8">
                 <div className="absolute inset-0 bg-indigo-500/20 blur-[100px] animate-pulse" />
                 <div className="relative w-32 h-32 bg-slate-900 border border-white/10 rounded-[2.5rem] flex items-center justify-center text-indigo-400 shadow-2xl transition-all duration-700 group-hover:scale-110 group-hover:shadow-indigo-500/20">
                    <Upload size={48} />
                 </div>
              </div>
              
              <div className="text-center px-8 z-10">
                <h3 className="text-4xl font-black text-white mb-4 tracking-tight">ВЫБЕРИТЕ ФОТО</h3>
                <p className="text-slate-500 max-w-sm mx-auto text-lg leading-relaxed font-semibold">
                    Перетащите до 50 оригинальных снимков <br/>
                    <span className="text-white">для мгновенной очистки ИИ.</span>
                </p>
                <div className="mt-12 flex gap-8 justify-center opacity-30 grayscale group-hover:grayscale-0 group-hover:opacity-100 transition-all">
                    <div className="flex flex-col items-center gap-2">
                        <Sparkles size={20} className="text-indigo-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Neural</span>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                        <Archive size={20} className="text-violet-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Auto ZIP</span>
                    </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-10 pb-32">
              {/* Dashboard Container */}
              <div className="sticky top-6 z-50 bg-[#020617]/70 backdrop-blur-3xl p-6 rounded-[2.5rem] border border-white/10 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="flex items-center gap-8">
                    <div className="relative w-20 h-20">
                        <svg className="w-full h-full -rotate-90">
                            <circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-800" />
                            <motion.circle 
                                cx="40" cy="40" r="36" 
                                fill="none" stroke="currentColor" strokeWidth="4" 
                                className="text-indigo-500" 
                                strokeDasharray={226} 
                                initial={{ strokeDashoffset: 226 }}
                                animate={{ strokeDashoffset: 226 - (226 * files.filter(f => f.status === 'done').length / files.length) }}
                                transition={{ duration: 0.8 }}
                            />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                             <div className="text-[13px] font-black text-white">{Math.round((files.filter(f => f.status === 'done').length / files.length) * 100)}%</div>
                        </div>
                    </div>
                    <div>
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-2">Neural Status Controller</div>
                        <div className="flex items-center gap-4">
                            <div className="text-3xl font-bold text-white">{files.filter(f => f.status === 'done').length} <span className="text-slate-700 text-xl font-normal">/ {files.length}</span></div>
                            <div className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase rounded-lg border border-indigo-500/20">Operational</div>
                        </div>
                    </div>
                </div>
                
                <div className="flex flex-wrap gap-4 w-full lg:w-auto justify-center">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="px-6 py-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all font-black text-[10px] uppercase tracking-widest text-slate-300"
                        disabled={isProcessingAll}
                    >
                        <Plus size={16} className="inline mr-2" /> Добавить
                    </button>
                    <button 
                        onClick={processBatch}
                        className="px-12 py-4 rounded-2xl bg-indigo-600 text-white hover:bg-indigo-500 transition-all font-black text-[10px] uppercase tracking-[0.2em] shadow-[0_0_50px_-5px_rgba(79,70,229,0.5)] disabled:opacity-50"
                        disabled={isProcessingAll || files.every(f => f.status === 'done')}
                    >
                        {isProcessingAll ? <Loader2 size={16} className="animate-spin inline mr-2" /> : <RefreshCcw size={16} className="inline mr-2" />}
                        Очистить всё
                    </button>
                    {files.some(f => f.status === 'done') && (
                      <div className="flex gap-2">
                        <button 
                            onClick={downloadZip}
                            className="px-8 py-4 rounded-2xl bg-emerald-600 text-white hover:bg-emerald-500 transition-all font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3"
                        >
                            <Archive size={16} /> Скачать ZIP
                        </button>
                        <button 
                            onClick={clearDone}
                            className="px-4 py-4 rounded-2xl bg-white/5 border border-white/5 text-slate-500 hover:text-white transition-all"
                        >
                            <X size={16} />
                        </button>
                      </div>
                    )}
                </div>
              </div>

              {/* Advanced Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                <AnimatePresence mode="popLayout">
                  {files.map((file) => (
                    <motion.div
                      layout
                      key={file.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="group relative bg-[#0a0f1e] rounded-[2.5rem] overflow-hidden border border-white/5 p-4 hover:border-indigo-500/40 transition-all"
                    >
                      <div className="relative h-64 bg-black rounded-[2rem] overflow-hidden shadow-2xl">
                        {file.status === 'done' && file.processed ? (
                             <img src={file.processed} alt={file.name} className="w-full h-full object-cover transition-opacity duration-700" />
                        ) : (
                             <img src={file.original} alt={file.name} className="w-full h-full object-cover opacity-40 grayscale" />
                        )}

                        <div className="absolute top-4 left-4 flex gap-2">
                            <span className={`px-4 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                                file.status === 'done' ? 'bg-emerald-500 text-black' : 
                                file.status === 'processing' ? 'bg-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)]' : 
                                file.status === 'error' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                                'bg-white/10 text-slate-500'
                            }`}>
                                {file.status}
                            </span>
                        </div>

                        <button 
                            onClick={() => removeFile(file.id)}
                            className="absolute top-4 right-4 p-2 bg-black/40 backdrop-blur-md rounded-xl text-white/50 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                            disabled={isProcessingAll}
                        >
                            <X size={16} />
                        </button>

                        {file.status === 'processing' && (
                            <div className="absolute inset-0 bg-indigo-950/20 backdrop-blur-[2px] flex flex-col items-center justify-center p-8 text-center">
                                <Loader2 size={40} className="animate-spin text-indigo-400 mb-4" />
                                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 animate-pulse">Neural Path Extraction...</span>
                            </div>
                        )}
                        
                        {file.status === 'error' && (
                            <div className="absolute inset-0 bg-red-950/50 flex flex-col items-center justify-center p-8 text-center">
                                <AlertTriangle size={32} className="text-red-400 mb-4" />
                                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Restoration Failed</span>
                            </div>
                        )}
                      </div>

                      <div className="p-4 pt-6 flex items-center justify-between">
                        <div className="flex-1 pr-4">
                            <h4 className="text-[11px] font-black text-slate-500 truncate uppercase tracking-[0.2em]">{file.name}</h4>
                        </div>
                        
                        {file.status === 'done' ? (
                            <a 
                                href={file.processed!} 
                                download={`restored-${file.name}`}
                                className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 hover:bg-indigo-500/20 transition-all"
                            >
                                <Download size={18} />
                            </a>
                        ) : (
                            <button 
                                onClick={() => processSingleImage(file)}
                                className="w-12 h-12 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-white/10 transition-all disabled:opacity-20"
                                disabled={isProcessingAll}
                            >
                                <Sparkles size={18} />
                            </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </main>
      </div>
      
      <input 
        type="file" 
        className="hidden" 
        ref={fileInputRef}
        onChange={onFileChange}
        accept="image/*"
        multiple
      />
    </div>
  );
}
