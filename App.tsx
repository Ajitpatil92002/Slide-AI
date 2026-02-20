
import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Maximize, Info, ImageOff, Sparkles, Loader2, ArrowRight, RotateCcw, Download } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import pptxgen from "pptxgenjs";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface Slide {
  id: number;
  imageUrl: string;
  title: string;
  subtitle: string;
  description: string;
  isImageLoading: boolean;
}

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [slideCount, setSlideCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showInfo, setShowInfo] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  const generateSlides = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    
    try {
      const contentResponse = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Generate a ${slideCount}-slide presentation deck for the following topic: "${prompt}". 
        For each slide provide a high-level title, a short subtitle, a 2-3 sentence description, 
        and a very detailed descriptive prompt for an image generation model that captures the essence of this slide.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                description: { type: Type.STRING },
                imagePrompt: { type: Type.STRING, description: "Detailed visual description for image generation" }
              },
              required: ["title", "subtitle", "description", "imagePrompt"]
            }
          }
        }
      });

      const generatedData = JSON.parse(contentResponse.text);
      
      const initialSlides: Slide[] = generatedData.map((item: any, index: number) => ({
        id: index + 1,
        imageUrl: '',
        title: item.title.toUpperCase(),
        subtitle: item.subtitle,
        description: item.description,
        isImageLoading: true
      }));
      setSlides(initialSlides);

      generatedData.forEach(async (item: any, index: number) => {
        try {
          const imageResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: `A professional, cinematic 16:9 widescreen presentation visual for: ${item.imagePrompt}. Ensure the composition is clean and centered. 4k resolution.` }] },
            config: { imageConfig: { aspectRatio: "16:9" } }
          });

          let base64Image = '';
          for (const part of imageResponse.candidates[0].content.parts) {
            if (part.inlineData) {
              base64Image = `data:image/png;base64,${part.inlineData.data}`;
              break;
            }
          }

          setSlides(prev => prev.map(s => s.id === index + 1 ? { ...s, imageUrl: base64Image, isImageLoading: false } : s));
        } catch (err) {
          console.error(`Failed image generation for slide ${index + 1}:`, err);
          setSlides(prev => prev.map(s => s.id === index + 1 ? { ...s, isImageLoading: false } : s));
          setImageErrors(prev => ({ ...prev, [index + 1]: true }));
        }
      });

      setCurrentSlide(0);
    } catch (error) {
      console.error("Failed to generate slides:", error);
      alert("Something went wrong with the AI generation. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const exportToPPT = async () => {
    if (slides.length === 0) return;
    setIsExporting(true);
    try {
      const pres = new pptxgen();
      pres.layout = 'LAYOUT_16x9';

      slides.forEach(slide => {
        const pptSlide = pres.addSlide();
        pptSlide.background = { color: '0A0A0A' };

        // Add Image
        if (slide.imageUrl) {
          pptSlide.addImage({
            data: slide.imageUrl,
            x: 0, y: 0, w: '100%', h: '100%',
            sizing: { type: 'contain' }
          });
        }

        // Add semi-transparent overlay for text readability at bottom
        pptSlide.addShape(pres.ShapeType.rect, {
          x: 0, y: '65%', w: '100%', h: '35%',
          fill: { color: '000000', transparency: 30 }
        });

        // Add Subtitle
        pptSlide.addText(slide.subtitle.toUpperCase(), {
          x: 0.5, y: '70%', w: '90%',
          fontSize: 12, color: '60A5FA', bold: true, charSpacing: 4
        });

        // Add Title
        pptSlide.addText(slide.title, {
          x: 0.5, y: '75%', w: '90%',
          fontSize: 32, color: 'FFFFFF', bold: true, fontFace: 'Georgia'
        });

        // Add Description
        pptSlide.addText(slide.description, {
          x: 0.5, y: '85%', w: '80%',
          fontSize: 14, color: 'CCCCCC', italic: false
        });
      });

      await pres.writeFile({ fileName: `AI_Presentation_${prompt.replace(/\s+/g, '_')}.pptx` });
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export PowerPoint.");
    } finally {
      setIsExporting(false);
    }
  };

  const nextSlide = useCallback(() => {
    setSlides(prev => {
      if (prev.length === 0) return prev;
      setCurrentSlide(curr => (curr === prev.length - 1 ? 0 : curr + 1));
      return prev;
    });
  }, []);

  const prevSlide = useCallback(() => {
    setSlides(prev => {
      if (prev.length === 0) return prev;
      setCurrentSlide(curr => (curr === 0 ? prev.length - 1 : curr - 1));
      return prev;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (slides.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === ' ') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides, nextSlide, prevSlide]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => console.error(e));
    } else {
      document.exitFullscreen();
    }
  };

  const reset = () => {
    setSlides([]);
    setPrompt('');
    setSlideCount(5);
    setImageErrors({});
  };

  if (slides.length === 0) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-white font-sans">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 via-black to-purple-900/10 pointer-events-none" />
        <div className="relative z-10 w-full max-w-xl text-center">
          <div className="mb-6 flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-2xl">
              <Sparkles className="text-black" size={32} />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold mb-3 tracking-tight">Slide AI</h1>
          <p className="text-white/40 text-base mb-10 font-light">Enter topic & length. We handle story and art.</p>
          
          <div className="flex flex-col gap-4">
            <div className="flex gap-4">
              <div className="flex-1 relative group">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && generateSlides()}
                  placeholder="Your presentation topic..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-5 text-lg focus:outline-none focus:ring-1 focus:ring-white/20 transition-all placeholder:text-white/10 glass"
                  disabled={isGenerating}
                />
              </div>
              <div className="w-24 group relative">
                <div className="absolute -top-6 left-0 text-[10px] font-bold text-white/30 tracking-widest uppercase">Slides</div>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={slideCount}
                  onChange={(e) => setSlideCount(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-5 text-center text-lg focus:outline-none focus:ring-1 focus:ring-white/20 glass"
                  disabled={isGenerating}
                />
              </div>
            </div>
            
            <button
              onClick={generateSlides}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-5 bg-white text-black rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-neutral-200 transition-all disabled:opacity-50 shadow-xl"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Generating {slideCount} Slides...</span>
                </>
              ) : (
                <>Create Presentation <ArrowRight size={18} /></>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-[#050505] overflow-hidden select-none text-white font-sans">
      {/* Background Ambience */}
      {slides.map((slide, index) => (
        <div
          key={`bg-${slide.id}`}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === currentSlide ? 'opacity-30' : 'opacity-0'
          }`}
        >
          {slide.imageUrl && !imageErrors[slide.id] && (
            <img src={slide.imageUrl} alt="" className="w-full h-full object-cover blur-[100px] scale-110" />
          )}
        </div>
      ))}

      {/* Main Slide Content */}
      <div className="absolute inset-0 flex items-center justify-center p-4 md:p-8 lg:p-12">
        <div className="relative w-full h-full max-w-6xl mx-auto flex flex-col">
          <div className="flex-1 relative overflow-hidden rounded-2xl shadow-2xl border border-white/5 bg-neutral-950 flex items-center justify-center">
             {slides.map((slide, index) => (
              <div
                key={`content-${slide.id}`}
                className={`absolute inset-0 transition-all duration-700 ease-in-out flex items-center justify-center ${
                  index === currentSlide 
                    ? 'opacity-100 translate-x-0' 
                    : 'opacity-0 translate-x-12 pointer-events-none'
                }`}
              >
                {slide.isImageLoading ? (
                  <div className="flex flex-col items-center gap-3 text-white/20">
                    <Loader2 className="animate-spin" size={32} />
                    <span className="text-[10px] font-bold tracking-[0.3em]">AI IMAGING...</span>
                  </div>
                ) : !imageErrors[slide.id] ? (
                  <img 
                    src={slide.imageUrl} 
                    className="w-full h-full object-contain" 
                    alt={slide.title}
                    onError={() => setImageErrors(prev => ({ ...prev, [slide.id]: true }))}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-white/10">
                    <ImageOff size={48} />
                    <span className="text-[10px] font-bold tracking-widest uppercase">Failed to load visual</span>
                  </div>
                )}
                
                <div className={`absolute inset-x-0 bottom-0 p-8 pb-14 bg-gradient-to-t from-black via-black/80 to-transparent backdrop-blur-[1px] transition-all duration-700 ${showInfo ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'}`}>
                   <div className="max-w-3xl">
                     <h2 className="text-[10px] font-bold tracking-[0.5em] text-blue-400 mb-2 uppercase opacity-90">
                       {slide.subtitle}
                     </h2>
                     <h1 className="text-3xl md:text-5xl font-serif font-bold mb-4 leading-tight drop-shadow-lg">
                       {slide.title}
                     </h1>
                     <p className="text-base md:text-xl text-white/80 leading-relaxed font-light drop-shadow-md">
                       {slide.description}
                     </p>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* COMPACT Navigation Controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-6 px-5 py-2.5 glass rounded-full shadow-xl z-50">
        <button onClick={prevSlide} className="p-2 text-white/40 hover:text-white transition-all active:scale-90">
          <ChevronLeft size={18} />
        </button>
        <div className="flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-1 rounded-full transition-all duration-300 ${
                index === currentSlide ? 'w-6 bg-white' : 'w-1 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
        <button onClick={nextSlide} className="p-2 text-white/40 hover:text-white transition-all active:scale-90">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* COMPACT Top UI Bar */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-3">
          <button onClick={reset} className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-lg hover:bg-neutral-200 transition-all" title="New Deck">
            <RotateCcw className="text-black" size={16} />
          </button>
          <div className="hidden sm:block">
            <p className="text-[9px] font-black text-white/30 tracking-[0.3em] uppercase">Topic</p>
            <p className="text-sm font-semibold truncate max-w-[180px] opacity-70">"{prompt}"</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={exportToPPT} 
            disabled={isExporting}
            className="px-4 py-2.5 glass rounded-xl text-white/60 hover:text-white transition-all flex items-center gap-2 hover:bg-white/10" 
            title="Download PPT"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            <span className="text-xs font-bold uppercase tracking-wider hidden sm:inline">Export PPT</span>
          </button>
          <button onClick={() => setShowInfo(!showInfo)} className={`p-2.5 glass rounded-xl transition-all ${showInfo ? 'text-blue-400 border-blue-400/20' : 'text-white/40'}`} title="Toggle Text">
            <Info size={16} />
          </button>
          <button onClick={toggleFullscreen} className="p-2.5 glass rounded-xl text-white/40 hover:text-white transition-all" title="Fullscreen">
            <Maximize size={16} />
          </button>
        </div>
      </div>

      {/* COMPACT Counter */}
      <div className="absolute bottom-6 right-8 z-50 text-right opacity-30 hover:opacity-100 transition-opacity">
        <div className="text-white font-serif text-3xl italic leading-none">
          {String(currentSlide + 1).padStart(2, '0')}
        </div>
        <div className="text-[8px] font-black tracking-[0.4em] uppercase mt-1">
          {currentSlide + 1} / {slides.length}
        </div>
      </div>
    </div>
  );
};

export default App;