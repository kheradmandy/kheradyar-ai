import React, { useRef, useEffect, useState } from 'react';
import { MicrophoneIcon } from './Icons';

interface VoiceTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    onValueChange: (val: string) => void;
    lang?: string;
    showMicrophone?: boolean;
}

const VoiceTextarea = React.forwardRef<HTMLTextAreaElement, VoiceTextareaProps>(({ onValueChange, lang = 'fa-IR', showMicrophone = true, value, className, ...props }, ref) => {
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) return;
        const recognition = new SpeechRecognitionAPI();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
            }
            if (finalTranscript) {
                onValueChange((value as string || '') + ' ' + finalTranscript.trim());
            }
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        return () => { if (recognitionRef.current) recognitionRef.current.stop(); };
    }, [onValueChange, value]);

    const toggleListening = () => {
        if (!recognitionRef.current) return;
        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            recognitionRef.current.lang = lang === 'fa' ? 'fa-IR' : (lang || 'fa-IR');
            try {
                recognitionRef.current.start();
                setIsListening(true);
            } catch (e) {
                recognitionRef.current.stop();
                setTimeout(() => recognitionRef.current.start(), 100);
            }
        }
    };

    return (
        <div className="relative w-full">
            <textarea
                value={value}
                onChange={(e) => onValueChange(e.target.value)}
                className={`w-full ${className || ''}`} ref={ref}
                {...props}
            />
            {showMicrophone && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) && (
                <button 
                    type="button" 
                    onClick={toggleListening} 
                    className={`absolute bottom-3 rtl:left-3 ltr:right-3 p-2 rounded-full transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-[var(--color-bg-light)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary-accent)]'}`}
                    title={lang === 'fa' ? 'تایپ صوتی' : 'Voice Typing'}
                >
                    <MicrophoneIcon className="w-4 h-4" />
                </button>
            )}
        </div>
    );
});

export default VoiceTextarea;
