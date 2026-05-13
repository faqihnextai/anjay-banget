import { useState, useCallback, useRef, ChangeEvent, DragEvent } from 'react';
import { 
  Upload, 
  Trash2, 
  Sparkles, 
  Download, 
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Maximize2,
  ChevronRight,
  Eraser,
  Wand2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getGeminiClient } from './lib/gemini';

interface ProcessedImage {
  id: string;
  original: string;
  processed?: string;
  instruction: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  error?: string;
}

export default function App() {
  const [image, setImage] = useState<ProcessedImage | null>(null);
  const [inputRef, setInputRef] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage({
          id: Math.random().toString(36).substr(2, 9),
          original: event.target?.result as string,
          instruction: '',
          status: 'idle'
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage({
          id: Math.random().toString(36).substr(2, 9),
          original: event.target?.result as string,
          instruction: '',
          status: 'idle'
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!image || !inputRef) return;

    setImage(prev => prev ? { ...prev, status: 'processing' } : null);

    try {
      const ai = getGeminiClient();
      
      // Extract base64 correctly
      const base64Data = image.original.split(',')[1];
      const mimeType = image.original.split(';')[0].split(':')[1];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType,
              },
            },
            {
              text: `Instruction: ${inputRef}. Please perform the edit as requested and return ONLY the edited image.`,
            },
          ],
        },
      });

      let foundImageUrl: string | undefined;
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          foundImageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (foundImageUrl) {
        setImage(prev => prev ? { 
          ...prev, 
          processed: foundImageUrl, 
          status: 'completed' 
        } : null);
      } else {
        throw new Error("No image was returned from the AI. Try a different instruction.");
      }
    } catch (err: any) {
      setImage(prev => prev ? { 
        ...prev, 
        status: 'error', 
        error: err.message || "Failed to process image" 
      } : null);
    }
  };

  const downloadResult = () => {
    if (!image?.processed) return;
    const link = document.createElement('a');
    link.href = image.processed;
    link.download = `snapclean-${image.id}.png`;
    link.click();
  };

  const reset = () => {
    setImage(null);
    setInputRef('');
  };

  const suggestions = [
    "Remove background",
    "Clean up dust and scratches",
    "Make the background pure white",
    "Add a soft shadow below the product",
    "Improve lighting and contrast",
    "Place the product in a minimalist studio set"
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white font-sans selection:bg-orange-500/30">
      {/* Visual background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-px h-full bg-white/5" />
        <div className="absolute top-0 right-1/4 w-px h-full bg-white/5" />
        <div className="absolute top-1/4 left-0 w-full h-px bg-white/5" />
        <div className="absolute top-3/4 left-0 w-full h-px bg-white/5" />
      </div>

      <header className="relative border-b border-white/10 px-6 py-4 flex items-center justify-between backdrop-blur-md bg-black/50 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.3)]">
            <Wand2 className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">SnapClean <span className="text-orange-500">AI</span></h1>
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Product Photo Studio</p>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center gap-6">
          <a href="#" className="text-xs uppercase tracking-widest text-white/60 hover:text-white transition-colors">How it works</a>
          <a href="#" className="text-xs uppercase tracking-widest text-white/60 hover:text-white transition-colors">Pricing</a>
          <button className="bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg text-xs font-medium transition-all">
            My Workspace
          </button>
        </nav>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[1fr,320px] gap-8">
          
          <div className="space-y-8">
            <AnimatePresence mode="wait">
              {!image ? (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="aspect-video w-full rounded-2xl border-2 border-dashed border-white/10 bg-white/[0.02] flex flex-col items-center justify-center p-12 group hover:border-orange-500/50 transition-all cursor-pointer overflow-hidden relative"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="absolute inset-0 bg-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-white/40 group-hover:text-orange-500 transition-colors" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-2">Drop your product photo</h3>
                  <p className="text-white/40 max-w-sm text-center">
                    Drag and drop your high-resolution image here, or click to browse files.
                  </p>
                  <input 
                    type="file" 
                    className="hidden" 
                    onChange={handleUpload} 
                    accept="image/*"
                    ref={fileInputRef}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="editor"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="grid md:grid-cols-2 gap-6"
                >
                  {/* Before */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Original Source</span>
                      <button 
                        onClick={reset}
                        className="text-white/40 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="aspect-square w-full rounded-xl overflow-hidden border border-white/10 bg-black shadow-2xl relative">
                      <img 
                        src={image.original} 
                        alt="Original" 
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-mono border border-white/10">BEFORE</div>
                    </div>
                  </div>

                  {/* After */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Clean Output</span>
                      {image.status === 'completed' && (
                        <button 
                          onClick={downloadResult}
                          className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-orange-500 hover:text-orange-400 font-bold transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          Download
                        </button>
                      )}
                    </div>
                    <div className="aspect-square w-full rounded-xl overflow-hidden border border-white/10 bg-[#121214] shadow-2xl relative group">
                      {image.status === 'processing' ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px]">
                          <Loader2 className="w-10 h-10 text-orange-500 animate-spin mb-4" />
                          <p className="text-sm font-mono text-white/60 animate-pulse">CLEANING PIXELS...</p>
                        </div>
                      ) : image.status === 'completed' && image.processed ? (
                        <>
                          <img 
                            src={image.processed} 
                            alt="Processed" 
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-2 right-2 bg-orange-500/80 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-bold text-black">AFTER</div>
                          <motion.div 
                            initial={{ x: '-100%' }}
                            animate={{ x: '200%' }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                            className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none"
                          />
                        </>
                      ) : image.status === 'error' ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-red-500/5">
                          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                          <p className="text-sm text-red-400 font-medium mb-2">Processing Failed</p>
                          <p className="text-xs text-white/40">{image.error}</p>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center opacity-40">
                          <ImageIcon className="w-12 h-12 mb-4" />
                          <p className="text-xs uppercase tracking-tighter">Ready for magic</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Instruction Area */}
            <div className={`transition-all duration-500 ${!image ? 'opacity-20 pointer-events-none scale-95 blur-sm' : 'opacity-100'}`}>
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                  <Sparkles className="w-24 h-24" />
                </div>
                
                <label className="text-[10px] uppercase tracking-widest text-white/40 font-mono mb-4 block">Instruction Prompt</label>
                <div className="relative group">
                  <input
                    type="text"
                    value={inputRef}
                    onChange={(e) => setInputRef(e.target.value)}
                    placeholder="e.g. Remove background and make it high contrast..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl py-4 px-6 pr-32 focus:outline-none focus:border-orange-500/50 transition-all text-lg placeholder:text-white/20"
                    onKeyDown={(e) => e.key === 'Enter' && processImage()}
                  />
                  <button
                    disabled={!inputRef || image?.status === 'processing'}
                    onClick={processImage}
                    className="absolute right-2 top-2 bottom-2 bg-orange-500 hover:bg-orange-400 disabled:bg-white/10 disabled:text-white/20 px-6 rounded-lg font-bold text-black flex items-center gap-2 transition-all active:scale-95 shadow-[0_0_15px_rgba(249,115,22,0.2)]"
                  >
                    {image?.status === 'processing' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Run Magic
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-mono mb-4">Quick Presets</h4>
              <div className="flex flex-col gap-2">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setInputRef(s)}
                    className="text-left py-2 px-3 rounded-lg hover:bg-white/5 text-xs text-white/60 hover:text-white transition-all flex items-center justify-between group"
                  >
                    {s}
                    <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-mono mb-4">Pro Tips</h4>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <div className="w-5 h-5 rounded bg-orange-500/10 flex items-center justify-center flex-shrink-0 text-orange-500">
                    <Maximize2 className="w-3 h-3" />
                  </div>
                  <p className="text-[11px] text-white/50 leading-relaxed">Use high-resolution photos for the best cleaning results.</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-5 h-5 rounded bg-orange-500/10 flex items-center justify-center flex-shrink-0 text-orange-500">
                    <Eraser className="w-3 h-3" />
                  </div>
                  <p className="text-[11px] text-white/50 leading-relaxed">Be specific about what you want to remove vs keep.</p>
                </li>
              </ul>
            </section>

            <div className="p-4 rounded-xl border border-orange-500/20 bg-orange-500/5">
              <p className="text-[10px] text-orange-500/70 font-mono uppercase leading-tight mb-2 flex items-center gap-2">
                <Sparkles className="w-3 h-3" />
                V2 Engine Active
              </p>
              <p className="text-[11px] text-orange-500/50">Powered by Gemini 2.5 Flash Image. Optimized for product aesthetics.</p>
            </div>
          </aside>

        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5 mt-12 flex flex-col md:flex-row items-center justify-between gap-6 text-white/20">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-white/10 rounded flex items-center justify-center">
            <Wand2 className="w-3 h-3" />
          </div>
          <p className="text-xs font-mono">SNAPCLEAN.AI — MODEL_012</p>
        </div>
        <div className="flex gap-8 text-[10px] uppercase tracking-widest font-bold">
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Security</a>
          <a href="#" className="hover:text-white transition-colors">Documentation</a>
        </div>
      </footer>
    </div>
  );
}
