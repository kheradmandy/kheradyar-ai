import { synthesizeSpeechViaServer } from '../services/geminiService';

/**
 * High-Fidelity Text-To-Speech (TTS) Engine for KheradYar
 * Dual-tier architecture:
 * 1. Primary (Online): Neural Server TTS (/api/tts backed by gemini-3.8-flash-lite-tts) for natural
 *    Persian, Arabic, and English legal narration without needing OS voice packs.
 * 2. Fallback (Offline / Error): Browser Web SpeechSynthesis adhering strictly to Persian -> Arabic
 *    phonetic fallback protocol (never switching to English for Persian/Arabic text).
 */

export interface SpeechPlaybackState {
    isPlaying: boolean;
    isPaused: boolean;
    currentChunkIndex: number;
    totalChunks: number;
    progress: number; // 0 to 100
    voiceName?: string;
    langUsed?: string;
    currentText?: string;
    engineUsed?: 'neural' | 'browser';
}

export type SpeechStateListener = (state: SpeechPlaybackState) => void;

class SpeechPlayer {
    private currentUtterance: SpeechSynthesisUtterance | null = null;
    private currentAudio: HTMLAudioElement | null = null;
    private currentAudioUrl: string | null = null;
    private chunks: string[] = [];
    private currentChunkIndex: number = 0;
    private isPlaying: boolean = false;
    private isPaused: boolean = false;
    private listeners: Set<SpeechStateListener> = new Set();
    private activeVoice: SpeechSynthesisVoice | null = null;
    private activeLang: string = 'fa-IR';
    private currentText: string | undefined = undefined;
    private engineUsed: 'neural' | 'browser' = 'neural';
    private playbackRate: number = 1.0;
    private sessionToken: number = 0;

    constructor() {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.onvoiceschanged = () => {
                this.findBestVoice(this.activeLang);
            };
        }
    }

    public subscribe(listener: SpeechStateListener): () => void {
        this.listeners.add(listener);
        listener(this.getState());
        return () => this.listeners.delete(listener);
    }

    private emit() {
        const state = this.getState();
        this.listeners.forEach(fn => fn(state));
    }

    public getState(): SpeechPlaybackState {
        const total = this.chunks.length;
        const progress = total > 0 ? Math.round(((this.currentChunkIndex + 1) / total) * 100) : 0;
        return {
            isPlaying: this.isPlaying,
            isPaused: this.isPaused,
            currentChunkIndex: this.currentChunkIndex,
            totalChunks: total,
            progress: Math.min(progress, 100),
            voiceName: this.engineUsed === 'neural' ? 'Gemini 3.8 Neural Voice' : this.activeVoice?.name,
            langUsed: this.activeLang,
            currentText: this.currentText,
            engineUsed: this.engineUsed,
        };
    }

    public findBestVoice(preferredLang: string = 'fa-IR'): SpeechSynthesisVoice | null {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return null;

        const isPersianTarget =
            preferredLang.startsWith('fa') ||
            preferredLang.includes('persian') ||
            preferredLang.includes('farsi');

        if (isPersianTarget) {
            const faVoice = voices.find(v =>
                v.lang.toLowerCase().startsWith('fa') ||
                v.name.toLowerCase().includes('persian') ||
                v.name.toLowerCase().includes('farsi') ||
                v.name.toLowerCase().includes('dilara')
            );
            if (faVoice) {
                this.activeVoice = faVoice;
                this.activeLang = faVoice.lang || 'fa-IR';
                return faVoice;
            }

            const arPreferred = voices.find(v =>
                (v.lang.toLowerCase().startsWith('ar') || v.name.toLowerCase().includes('arabic')) &&
                (v.name.toLowerCase().includes('laila') || v.name.toLowerCase().includes('muna') || v.name.toLowerCase().includes('tariq'))
            );
            if (arPreferred) {
                this.activeVoice = arPreferred;
                this.activeLang = arPreferred.lang || 'ar-SA';
                return arPreferred;
            }

            const anyArVoice = voices.find(v => v.lang.toLowerCase().startsWith('ar') || v.name.toLowerCase().includes('arabic'));
            if (anyArVoice) {
                this.activeVoice = anyArVoice;
                this.activeLang = anyArVoice.lang || 'ar-SA';
                return anyArVoice;
            }
        } else {
            const matchVoice = voices.find(v => v.lang.toLowerCase().startsWith(preferredLang.slice(0, 2).toLowerCase()));
            if (matchVoice) {
                this.activeVoice = matchVoice;
                this.activeLang = matchVoice.lang;
                return matchVoice;
            }
        }

        return voices[0] || null;
    }

    public prepareSpeechText(rawText: string): string {
        if (!rawText) return '';
        let cleaned = rawText
            .replace(/\[متادیتای پاسخ\][\s\S]*?(?=(###|##|بخش الف|Section A|### بخش|## بخش|$))/gi, '')
            .replace(/\[metadata\][\s\S]*?(?=(###|##|Section A|$))/gi, '')
            .replace(/#+\s+/g, '')
            .replace(/\*+/g, '')
            .replace(/^\s*>\s*/gm, '')
            .replace(/^\s*[-*+]\s+/gm, '')
            .replace(/`+/g, '')
            .replace(/<[^>]*>/g, '')
            .replace(/[\uD800-\uDFFF\u2600-\u27BF]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return cleaned;
    }

    public chunkText(rawText: string, maxChunkLength: number = 180): string[] {
        const clean = this.prepareSpeechText(rawText);
        if (!clean) return [];
        if (clean.length <= maxChunkLength) return [clean];

        const chunks: string[] = [];
        const sentences = clean.split(/(?<=[.!?؟؛\n])/g);

        let current = '';
        for (const sentence of sentences) {
            const trimmed = sentence.trim();
            if (!trimmed) continue;

            if (trimmed.length > maxChunkLength) {
                const subParts = trimmed.split(/(?<=[,،؛])|\s+/g);
                for (const part of subParts) {
                    if ((current + ' ' + part).trim().length <= maxChunkLength) {
                        current = (current + ' ' + part).trim();
                    } else {
                        if (current) chunks.push(current);
                        current = part.trim();
                    }
                }
            } else if ((current + ' ' + trimmed).trim().length <= maxChunkLength) {
                current = (current + ' ' + trimmed).trim();
            } else {
                if (current) chunks.push(current);
                current = trimmed;
            }
        }

        if (current) chunks.push(current);
        return chunks.filter(c => c.length > 0);
    }

    private revokeAudioResource() {
        if (this.currentAudio) {
            try {
                this.currentAudio.pause();
                this.currentAudio.src = '';
            } catch {}
            this.currentAudio = null;
        }
        if (this.currentAudioUrl) {
            try { URL.revokeObjectURL(this.currentAudioUrl); } catch {}
            this.currentAudioUrl = null;
        }
    }

    public play(text: string, lang: string = 'fa', rate: number = 1.0): void {
        if (typeof window === 'undefined') return;

        this.stop();
        const myToken = ++this.sessionToken;
        this.currentText = text;
        this.playbackRate = rate;

        const hasPersian = /[\u0600-\u06FF]/.test(text);
        const preferredLangCode = hasPersian
            ? 'fa-IR'
            : (lang === 'fa' ? 'fa-IR' : (lang === 'ar' ? 'ar-SA' : 'en-US'));
        this.activeLang = preferredLangCode;

        const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
        const cleaned = this.prepareSpeechText(text);
        if (!cleaned) return;

        if (isOnline) {
            // Primary: Neural Server TTS in ~900-char natural paragraphs for crisp audio
            this.engineUsed = 'neural';
            this.chunks = this.chunkText(cleaned, 900);
            this.currentChunkIndex = 0;
            this.isPlaying = true;
            this.isPaused = false;
            this.emit();
            this.playNextNeuralChunk(myToken, preferredLangCode);
            return;
        }

        // Offline: Browser SpeechSynthesis fallback
        this.startBrowserFallback(cleaned, preferredLangCode, myToken);
    }

    private startBrowserFallback(cleanedText: string, preferredLangCode: string, token: number): void {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
            this.stop();
            return;
        }
        this.engineUsed = 'browser';
        this.activeLang = preferredLangCode;
        this.findBestVoice(preferredLangCode);
        this.chunks = this.chunkText(cleanedText, 180);
        this.currentChunkIndex = 0;
        this.isPlaying = true;
        this.isPaused = false;
        this.emit();
        this.playNextBrowserChunk(token);
    }

    private async playNextNeuralChunk(token: number, preferredLangCode: string): Promise<void> {
        if (token !== this.sessionToken || !this.isPlaying || this.isPaused) return;
        if (this.currentChunkIndex >= this.chunks.length) {
            this.stop();
            return;
        }

        const chunk = this.chunks[this.currentChunkIndex];
        try {
            const voiceName = preferredLangCode.startsWith('fa') ? 'Aoede' : 'Kore';
            const { audioBase64, mimeType } = await synthesizeSpeechViaServer(chunk, voiceName);
            if (token !== this.sessionToken || !this.isPlaying) return;

            const binary = atob(audioBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
            this.revokeAudioResource();
            this.currentAudioUrl = URL.createObjectURL(blob);
            const audio = new Audio(this.currentAudioUrl);
            audio.playbackRate = this.playbackRate;
            this.currentAudio = audio;

            audio.onended = () => {
                if (token !== this.sessionToken || !this.isPlaying || this.isPaused) return;
                this.currentChunkIndex++;
                this.emit();
                this.playNextNeuralChunk(token, preferredLangCode);
            };

            audio.onerror = () => {
                if (token !== this.sessionToken) return;
                console.warn('[SpeechPlayer] HTMLAudio playback failed, falling back to browser SpeechSynthesis.');
                const remaining = this.chunks.slice(this.currentChunkIndex).join(' ');
                this.startBrowserFallback(remaining, preferredLangCode, token);
            };

            if (!this.isPaused) {
                await audio.play();
            }
        } catch (err) {
            if (token !== this.sessionToken) return;
            console.warn('[SpeechPlayer] Neural TTS unavailable, switching to browser fallback:', err);
            const remaining = this.chunks.slice(this.currentChunkIndex).join(' ');
            this.startBrowserFallback(remaining, preferredLangCode, token);
        }
    }

    private playNextBrowserChunk(token: number): void {
        if (token !== this.sessionToken || !this.isPlaying || this.isPaused) return;

        if (this.currentChunkIndex >= this.chunks.length) {
            this.stop();
            return;
        }

        const chunk = this.chunks[this.currentChunkIndex];
        const utterance = new SpeechSynthesisUtterance(chunk);

        if (this.activeVoice) {
            utterance.voice = this.activeVoice;
        }
        utterance.lang = this.activeLang;
        utterance.rate = this.playbackRate;
        utterance.pitch = 1.0;

        utterance.onend = () => {
            if (token !== this.sessionToken || !this.isPlaying || this.isPaused) return;
            this.currentChunkIndex++;
            this.emit();
            setTimeout(() => {
                this.playNextBrowserChunk(token);
            }, 80);
        };

        utterance.onerror = () => {
            if (token !== this.sessionToken || !this.isPlaying) return;
            this.currentChunkIndex++;
            this.emit();
            setTimeout(() => {
                this.playNextBrowserChunk(token);
            }, 80);
        };

        this.currentUtterance = utterance;
        window.speechSynthesis.speak(utterance);
    }

    public pause(): void {
        if (!this.isPlaying) return;
        this.isPaused = true;
        if (this.currentAudio) {
            try { this.currentAudio.pause(); } catch {}
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try { window.speechSynthesis.pause(); } catch {}
        }
        this.emit();
    }

    public resume(): void {
        if (!this.isPaused) return;
        this.isPaused = false;
        if (this.engineUsed === 'neural' && this.currentAudio) {
            this.currentAudio.play().catch(() => {});
        } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try { window.speechSynthesis.resume(); } catch {}
        }
        this.emit();
    }

    public stop(): void {
        this.sessionToken++;
        this.revokeAudioResource();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch {}
        }
        this.currentUtterance = null;
        this.isPlaying = false;
        this.isPaused = false;
        this.currentChunkIndex = 0;
        this.chunks = [];
        this.currentText = undefined;
        this.emit();
    }

    public toggle(text: string, lang: string = 'fa', rate: number = 1.0): void {
        if (this.isPlaying && this.currentText === text) {
            if (this.isPaused) {
                this.resume();
            } else {
                this.pause();
            }
        } else {
            this.play(text, lang, rate);
        }
    }
}

export const speechPlayer = new SpeechPlayer();
