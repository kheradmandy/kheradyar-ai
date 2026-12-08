import React, { useState, useEffect } from 'react';

interface Slide {
    title: string;
    bullets: string[];
}

interface SlideShowModalProps {
    isOpen: boolean;
    onClose: () => void;
    text: string;
    lang: 'fa' | 'en';
}

export const extractSlidesFromText = (text: string, lang: 'fa' | 'en'): Slide[] => {
    if (!text) return [];
    
    const lines = text.split('\n');
    const slides: Slide[] = [];
    let currentSlide: Slide | null = null;
    
    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        
        // Detect bullet points or headings
        const isHeading = line.startsWith('#') || line.startsWith('###') || line.startsWith('##') || (line.startsWith('**') && line.endsWith('**') && line.length < 120);
        
        if (isHeading) {
            if (currentSlide && (currentSlide.title || currentSlide.bullets.length > 0)) {
                slides.push(currentSlide);
            }
            
            const cleanTitle = line
                .replace(/^[#\s*]+/, '')
                .replace(/\*\*+$/, '')
                .trim();
            
            currentSlide = {
                title: cleanTitle,
                bullets: []
            };
        } else {
            if (!currentSlide) {
                currentSlide = {
                    title: lang === 'fa' ? 'مقدمه و کلیات' : 'Introduction',
                    bullets: []
                };
            }
            
            const cleanText = line
                .replace(/^[-*+•\s\u2022\u25CF]+\s*/, '') // Remove various bullet chars
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .trim();
                
            if (cleanText.length > 3) {
                if (cleanText.length > 200) {
                    // Split very long paragraphs into multiple bullet points
                    const sentences = cleanText.split(/([.!?|۔]+)/).filter(Boolean);
                    let currentSentence = '';
                    for (let i = 0; i < sentences.length; i++) {
                        currentSentence += sentences[i];
                        if (currentSentence.length > 80 || i === sentences.length - 1) {
                            if (currentSentence.trim().length > 3) {
                                currentSlide.bullets.push(currentSentence.trim());
                            }
                            currentSentence = '';
                        }
                    }
                } else {
                    currentSlide.bullets.push(cleanText);
                }
            }
        }
    }
    
    if (currentSlide && (currentSlide.title || currentSlide.bullets.length > 0)) {
        slides.push(currentSlide);
    }
    
    // Fallback if no structured headings are found
    if (slides.length === 0) {
        const cleanContent = text.replace(/[*#]/g, '').trim();
        const paragraphs = cleanContent.split('\n\n').filter(p => p.trim().length > 10);
        
        if (paragraphs.length > 0) {
            paragraphs.forEach((p, index) => {
                slides.push({
                    title: lang === 'fa' ? `بخش ${index + 1}` : `Section ${index + 1}`,
                    bullets: p.split('. ').filter(s => s.trim().length > 5).map(s => s.trim() + '.')
                });
            });
        } else {
            slides.push({
                title: lang === 'fa' ? 'سند آموزشی' : 'Educational Presentation',
                bullets: [cleanContent]
            });
        }
    }
    

    // Process slides to enforce max bullets and prevent scrolling
    const MAX_BULLETS = 4;
    const finalSlides: Slide[] = [];
    
    for (const slide of slides) {
        if (slide.bullets.length > MAX_BULLETS) {
            for (let i = 0; i < slide.bullets.length; i += MAX_BULLETS) {
                finalSlides.push({
                    title: slide.title + (i > 0 ? (lang === 'fa' ? ' (ادامه)' : ' (Cont.)') : ''),
                    bullets: slide.bullets.slice(i, i + MAX_BULLETS)
                });
            }
        } else {
            finalSlides.push(slide);
        }
    }
    
    return finalSlides;

};

export const SlideShowModal: React.FC<SlideShowModalProps> = ({ isOpen, onClose, text, lang }) => {
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [slides, setSlides] = useState<Slide[]>([]);
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        if (isOpen && text) {
            const extracted = extractSlidesFromText(text, lang);
            setSlides(extracted);
            setCurrentSlideIndex(0);
            setIsPlaying(false);
        }
    }, [isOpen, text, lang]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (isPlaying && slides.length > 0) {
            timer = setInterval(() => {
                setCurrentSlideIndex((prevIndex) => {
                    if (prevIndex === slides.length - 1) {
                        setIsPlaying(false);
                        return prevIndex;
                    }
                    return prevIndex + 1;
                });
            }, 4500); // Auto-advance slide every 4.5 seconds
        }
        return () => clearInterval(timer);
    }, [isPlaying, slides]);

    if (!isOpen || slides.length === 0) return null;

    const isRtl = lang === 'fa';
    const currentSlide = slides[currentSlideIndex];

    const handleNext = () => {
        if (currentSlideIndex < slides.length - 1) {
            setCurrentSlideIndex(currentSlideIndex + 1);
        }
    };

    const handlePrev = () => {
        if (currentSlideIndex > 0) {
            setCurrentSlideIndex(currentSlideIndex - 1);
        }
    };

    const toggleFullscreen = () => {
        const elem = document.getElementById('slideshow-container');
        if (!elem) return;

        if (!isFullscreen) {
            if (elem.requestFullscreen) {
                elem.requestFullscreen();
            }
            setIsFullscreen(true);
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
            setIsFullscreen(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 z-[1000] flex flex-col bg-slate-950 text-white font-sans overflow-hidden" id="slideshow-modal">
            {/* Print Only style injection */}
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body * { visibility: hidden; }
                    #slideshow-print-area, #slideshow-print-area * { visibility: visible; }
                    #slideshow-print-area { position: absolute; left: 0; top: 0; width: 100%; }
                    .print-slide-page { page-break-after: always; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; padding: 2rem; border: none; background: white !important; color: black !important; }
                    .print-slide-title { font-size: 2.5rem; font-weight: bold; margin-bottom: 2rem; border-bottom: 2px solid #cbd5e1; padding-bottom: 0.5rem; color: #1e293b !important; font-family: 'Lalezar', cursive; }
                    .print-slide-bullet { font-size: 1.5rem; margin-bottom: 1rem; color: #334155 !important; line-height: 1.6; }
                    #slideshow-modal { display: none !important; }
                }
            ` }} />

            {/* Print-only template containing all slides */}
            <div id="slideshow-print-area" className="hidden">
                {slides.map((slide, sIdx) => (
                    <div key={sIdx} className="print-slide-page font-sans text-right" dir={isRtl ? "rtl" : "ltr"}>
                        <h2 className="print-slide-title">{slide.title}</h2>
                        <ul className="space-y-4 list-disc pr-6 pl-6">
                            {slide.bullets.map((b, bIdx) => (
                                <li key={bIdx} className="print-slide-bullet">{b}</li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>

            {/* Top Toolbar */}
            <header className="flex items-center justify-between gap-2 px-3 sm:px-6 py-3 sm:py-4 bg-slate-900 border-b border-slate-800 z-10">
                <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                    <button 
                        onClick={onClose} 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-black bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl transition cursor-pointer text-amber-500 hover:text-amber-400 flex-shrink-0"
                    >
                        {isRtl ? (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                                </svg>
                                <span className="hidden sm:inline">خروج از صفحات پاورپوینت</span>
                                <span className="sm:hidden">خروج</span>
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                </svg>
                                <span>Close</span>
                            </>
                        )}
                    </button>
                    <span className="hidden md:inline text-sm font-bold text-slate-400 truncate">
                        {isRtl ? 'صفحات پاورپوینت خودکار و تخصصی خردیار' : 'KheradYar Automated Educational Slides'}
                    </span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                    <button 
                        onClick={() => setIsPlaying(!isPlaying)} 
                        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold transition ${
                            isPlaying ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-slate-950 border-slate-800 hover:bg-slate-800 text-slate-300'
                        }`}
                    >
                        {isPlaying ? (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-amber-400 animate-pulse">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                                </svg>
                                <span className="hidden sm:inline">{isRtl ? 'توقف پخش خودکار' : 'Pause Autoplay'}</span>
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
                                </svg>
                                <span className="hidden sm:inline">{isRtl ? 'پخش خودکار' : 'Autoplay'}</span>
                            </>
                        )}
                    </button>

                    <button 
                        onClick={toggleFullscreen} 
                        className="px-2.5 sm:px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-slate-300 font-bold transition flex items-center gap-1"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L15 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 20.25v-4.5m0 4.5h-4.5m4.5 0L15 15" />
                        </svg>
                        <span className="hidden sm:inline">{isRtl ? 'تمام‌صفحه' : 'Full Screen'}</span>
                    </button>

                    <button 
                        onClick={handlePrint} 
                        className="px-2.5 sm:px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-amber-500 hover:text-amber-400 font-bold transition flex items-center gap-1"
                        title={isRtl ? 'خروجی چاپی یا ذخیره به صورت PDF صفحات پاورپوینت' : 'Print or Save Slides as PDF'}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.615 0-1.115-.493-1.12-1.107L6.34 18m11.32 0h-11.32m9.493-9.074a3.125 3.125 0 11-6.25 0 3.125 3.125 0 016.25 0zM16.5 12V8.25a2.25 2.25 0 00-2.25-2.25H9.75A2.25 2.25 0 007.5 8.25V12M18.75 12h-13.5" />
                        </svg>
                        <span className="hidden sm:inline">{isRtl ? 'پرینت / PDF پاورپوینت' : 'Print / Save PDF'}</span>
                    </button>
                </div>
            </header>

            {/* Slide Area Container */}
            <main 
                id="slideshow-container" 
                className="flex-grow flex items-center justify-center p-3 sm:p-6 bg-slate-950 relative overflow-y-auto"
                dir={isRtl ? 'rtl' : 'ltr'}
            >
                {/* Slide Card */}
                <div 
                    className="w-full max-w-5xl min-h-[260px] sm:aspect-[16/9] bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-14 shadow-2xl flex flex-col justify-between relative overflow-hidden animate-fadeIn"
                    id="active-slide-card"
                >
                    {/* Decorative accent orb */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

                    {/* Progress Bar inside Slide */}
                    <div className="absolute top-0 left-0 h-1 bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300" style={{ width: `${((currentSlideIndex + 1) / slides.length) * 100}%` }} />

                    {/* Top Tag & Slide Number */}
                    <div className="flex items-center justify-between text-xs text-slate-500 font-bold gap-2">
                        <span className="bg-slate-950 px-3 py-1 rounded-full border border-slate-800 text-amber-400">
                            {isRtl ? `صفحه ${currentSlideIndex + 1} از ${slides.length}` : `Slide ${currentSlideIndex + 1} of ${slides.length}`}
                        </span>
                        <span className="font-mono text-[10px] sm:text-xs truncate">KHERADYAR LEARNING ENGINE</span>
                    </div>

                    {/* Slide Content */}
                    <div className="flex-grow flex flex-col justify-center my-4 sm:my-8 text-right rtl:text-right ltr:text-left">
                        <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-100 font-lalezar mb-4 sm:mb-6 leading-tight border-r-4 rtl:border-r-4 ltr:border-l-4 ltr:border-r-0 border-amber-500 rtl:pr-4 ltr:pl-4">
                            {currentSlide?.title}
                        </h2>

                        <div className="space-y-3 overflow-y-auto flex flex-col justify-center flex-grow py-2">
                            {currentSlide?.bullets.length > 0 ? (
                                <ul className="space-y-2.5 sm:space-y-4 text-xs sm:text-sm md:text-lg text-slate-300 list-disc rtl:pr-5 ltr:pl-5">
                                    {currentSlide.bullets.map((bullet, idx) => (
                                        <li key={idx} className="leading-relaxed font-sans font-medium text-slate-300 hover:text-white transition-colors duration-150">
                                            {bullet}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-slate-400 text-sm md:text-xl italic leading-relaxed">
                                    {isRtl ? 'بدون جزییات بیشتر.' : 'No bullets on this slide.'}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Footer / Copyright inside Slide */}
                    <div className="border-t border-slate-800/80 pt-3 sm:pt-4 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 font-medium gap-2">
                        <span className="truncate">{isRtl ? 'دیوان هوشمند خِرَدیار - بستر نوین آموزش و شبیه‌سازی دادرسی' : 'KheradYar Intelligent Portal'}</span>
                        <span className="font-mono flex-shrink-0">© 2026 KheradYar</span>
                    </div>
                </div>

                {/* Left/Right floating manual overlay arrows */}
                <button 
                    onClick={handlePrev}
                    disabled={currentSlideIndex === 0}
                    className="absolute bottom-3 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 left-3 sm:left-4 p-2.5 sm:p-3 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-20 disabled:pointer-events-none shadow-xl hover:scale-105 active:scale-95 transition cursor-pointer"
                    title={isRtl ? 'صفحه قبلی' : 'Previous Slide'}
                >
                    {isRtl ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                        </svg>
                    )}
                </button>

                <button 
                    onClick={handleNext}
                    disabled={currentSlideIndex === slides.length - 1}
                    className="absolute bottom-3 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 right-3 sm:right-4 p-2.5 sm:p-3 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-20 disabled:pointer-events-none shadow-xl hover:scale-105 active:scale-95 transition cursor-pointer"
                    title={isRtl ? 'صفحه بعدی' : 'Next Slide'}
                >
                    {isRtl ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                        </svg>
                    )}
                </button>
            </main>

            {/* Bottom Nav indicators bar */}
            <footer className="py-4 bg-slate-900 border-t border-slate-800 px-6 flex items-center justify-between">
                <div className="flex gap-1.5 items-center justify-center flex-grow">
                    {slides.map((_, idx) => (
                        <button
                            key={idx}
                            onClick={() => setCurrentSlideIndex(idx)}
                            className={`h-2 rounded-full transition-all duration-200 ${
                                idx === currentSlideIndex 
                                    ? 'w-6 bg-amber-500' 
                                    : 'w-2 bg-slate-700 hover:bg-slate-500'
                            }`}
                            title={isRtl ? `صفحه ${idx + 1}` : `Slide ${idx + 1}`}
                        />
                    ))}
                </div>
            </footer>
        </div>
    );
};
