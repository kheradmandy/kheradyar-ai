import {
    getGuestTrialToken,
    getGuestDeviceId,
    getGuestDeviceCategory,
    handleApiErrorSignal,
    isForcedGuestUrlMode,
    getOwnerAdminKey,
} from './guestTrialService';
import { getCachedFirebaseIdToken } from './firebaseService';

export type LiveStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface LiveSessionConfig {
    systemInstruction?: string;
    voiceName?: string;
    extendedThinking?: boolean;
}

interface LiveClientEvents {
    onStatusChange: (status: LiveStatus) => void;
    onError: (error: string) => void;
    onAudioLevel: (level: number) => void;
    onInputTranscript?: (text: string) => void;
    onOutputTranscript?: (text: string) => void;
    onModelText?: (text: string) => void;
    onTurnComplete?: () => void;
    onInterrupted?: () => void;
    onModelReady?: (model: string) => void;
}

function int16ToBase64(pcm16: Int16Array): string {
    const bytes = new Uint8Array(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

function base64ToInt16(base64: string): Int16Array {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Int16Array(bytes.buffer);
}

function float32ToInt16(float32: Float32Array): Int16Array {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
        const s = Math.max(-1, Math.min(1, float32[i]));
        out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
}

export class GeminiLiveClient {
    private events: LiveClientEvents;
    private ws: WebSocket | null = null;
    private mediaStream: MediaStream | null = null;
    private inputAudioCtx: AudioContext | null = null;
    private outputAudioCtx: AudioContext | null = null;
    private processorNode: ScriptProcessorNode | null = null;
    private sourceNode: MediaStreamAudioSourceNode | null = null;
    private activeAudioSources: Set<AudioBufferSourceNode> = new Set();
    private nextPlaybackTime = 0;
    private isMuted = false;
    private manualDisconnect = false;

    constructor(events: LiveClientEvents) {
        this.events = events;
    }

    public setMuted(muted: boolean) {
        this.isMuted = muted;
    }

    public getMuted(): boolean {
        return this.isMuted;
    }

    async connect(config: LiveSessionConfig = {}): Promise<void> {
        this.disconnect();
        this.manualDisconnect = false;
        this.events.onStatusChange('connecting');

        if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
            this.events.onStatusChange('error');
            this.events.onError('مرورگر از دسترسی زنده به میکروفون پشتیبانی نمی‌کند.');
            return;
        }

        try {
            // 1. Request microphone stream early so permission failure is caught cleanly
            this.mediaStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });

            // 2. Open WebSocket to our backend /api/live bridge
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.host}/api/live`;
            const ws = new WebSocket(wsUrl);
            this.ws = ws;

            ws.onopen = () => {
                ws.send(
                    JSON.stringify({
                        type: 'start',
                        trialToken: getGuestTrialToken(),
                        deviceId: getGuestDeviceId(),
                        deviceType: getGuestDeviceCategory(),
                        forceGuestMode: isForcedGuestUrlMode(),
                        adminKey: isForcedGuestUrlMode() ? undefined : getOwnerAdminKey() || undefined,
                        firebaseIdToken: isForcedGuestUrlMode() ? undefined : getCachedFirebaseIdToken() || undefined,
                        systemInstruction: config.systemInstruction || '',
                        voiceName: config.voiceName || 'Aoede',
                        extendedThinking: Boolean(config.extendedThinking),
                    })
                );
            };

            ws.onmessage = async (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    switch (msg.type) {
                        case 'ready': {
                            await this.startAudioPipeline();
                            this.events.onStatusChange('connected');
                            if (msg.model) {
                                this.events.onModelReady?.(msg.model);
                            }
                            break;
                        }
                        case 'audio': {
                            if (msg.data) {
                                await this.enqueueOutputPcm(msg.data);
                            }
                            break;
                        }
                        case 'input_transcription': {
                            if (msg.text) {
                                this.events.onInputTranscript?.(msg.text);
                            }
                            break;
                        }
                        case 'output_transcription': {
                            if (msg.text) {
                                this.events.onOutputTranscript?.(msg.text);
                            }
                            break;
                        }
                        case 'model_text': {
                            if (msg.text) {
                                this.events.onModelText?.(msg.text);
                            }
                            break;
                        }
                        case 'turn_complete': {
                            this.events.onTurnComplete?.();
                            break;
                        }
                        case 'interrupted': {
                            this.clearOutputPlayback();
                            this.events.onInterrupted?.();
                            break;
                        }
                        case 'error': {
                            if (msg.code === 'TRIAL_EXPIRED' || msg.code === 'PAID_SUBSCRIPTION_REQUIRED') {
                                handleApiErrorSignal(403, { error: { code: msg.code, message: msg.message } });
                            } else if (msg.code === 'FREE_DAILY_QUOTA_REACHED') {
                                handleApiErrorSignal(429, { error: { code: msg.code, quota: msg.quota, message: msg.message } });
                            } else if (
                                msg.code === 'TRIAL_REQUIRED' ||
                                msg.code === 'SERVER_GEMINI_CONFIG_REQUIRED' ||
                                msg.code === 'PERSONAL_API_KEY_REQUIRED'
                            ) {
                                handleApiErrorSignal(401, { error: { code: msg.code, provider: 'gemini', message: msg.message } });
                            }
                            this.events.onStatusChange('error');
                            this.events.onError(msg.message || 'خطا در نشست زنده صوتی');
                            break;
                        }
                        case 'closed': {
                            if (!this.manualDisconnect) {
                                this.cleanupAudio();
                                this.events.onStatusChange('disconnected');
                            }
                            break;
                        }
                    }
                } catch (e: any) {
                    console.warn('[GeminiLiveClient] Failed to parse message:', e);
                }
            };

            ws.onerror = () => {
                if (!this.manualDisconnect) {
                    this.events.onStatusChange('error');
                    this.events.onError('اتصال وب‌سوکت مشاوره زنده با سرور برقرار نشد.');
                }
            };

            ws.onclose = () => {
                this.cleanupAudio();
                if (!this.manualDisconnect) {
                    this.events.onStatusChange('disconnected');
                }
            };
        } catch (err: any) {
            this.cleanupAudio();
            this.events.onStatusChange('error');
            this.events.onError(err?.message || 'دسترسی به میکروفون یا سرور میسر نشد.');
        }
    }

    private async startAudioPipeline(): Promise<void> {
        if (!this.mediaStream) return;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        this.inputAudioCtx = new AudioCtx({ sampleRate: 16000 });
        if (this.inputAudioCtx.state === 'suspended') {
            await this.inputAudioCtx.resume();
        }

        this.outputAudioCtx = new AudioCtx({ sampleRate: 24000 });
        if (this.outputAudioCtx.state === 'suspended') {
            await this.outputAudioCtx.resume();
        }
        this.nextPlaybackTime = this.outputAudioCtx.currentTime;

        this.sourceNode = this.inputAudioCtx.createMediaStreamSource(this.mediaStream);
        this.processorNode = this.inputAudioCtx.createScriptProcessor(4096, 1, 1);

        this.processorNode.onaudioprocess = (event) => {
            if (this.isMuted || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
                this.events.onAudioLevel(0);
                return;
            }
            const inputData = event.inputBuffer.getChannelData(0);

            // Calculate RMS for UI visualizer
            let sumSq = 0;
            for (let i = 0; i < inputData.length; i++) {
                sumSq += inputData[i] * inputData[i];
            }
            const rms = Math.sqrt(sumSq / inputData.length);
            this.events.onAudioLevel(Math.min(1, rms * 5));

            const pcm16 = float32ToInt16(inputData);
            const base64 = int16ToBase64(pcm16);
            this.ws.send(
                JSON.stringify({
                    type: 'audio',
                    data: base64,
                    mimeType: `audio/pcm;rate=${this.inputAudioCtx?.sampleRate || 16000}`,
                })
            );
        };

        // Connect through a zero-gain sink so ScriptProcessorNode stays active without echo
        const silentGain = this.inputAudioCtx.createGain();
        silentGain.gain.value = 0;
        this.sourceNode.connect(this.processorNode);
        this.processorNode.connect(silentGain);
        silentGain.connect(this.inputAudioCtx.destination);
    }

    private async enqueueOutputPcm(base64Data: string): Promise<void> {
        if (!this.outputAudioCtx) return;
        if (this.outputAudioCtx.state === 'suspended') {
            await this.outputAudioCtx.resume();
        }

        const pcm16 = base64ToInt16(base64Data);
        if (pcm16.length === 0) return;

        const float32 = new Float32Array(pcm16.length);
        let sumSq = 0;
        for (let i = 0; i < pcm16.length; i++) {
            const sample = pcm16[i] / 32768;
            float32[i] = sample;
            sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / float32.length);
        this.events.onAudioLevel(Math.min(1, rms * 4));

        const audioBuffer = this.outputAudioCtx.createBuffer(1, float32.length, 24000);
        audioBuffer.getChannelData(0).set(float32);

        const source = this.outputAudioCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputAudioCtx.destination);

        const now = this.outputAudioCtx.currentTime;
        const startAt = Math.max(now + 0.01, this.nextPlaybackTime);
        source.start(startAt);
        this.nextPlaybackTime = startAt + audioBuffer.duration;

        this.activeAudioSources.add(source);
        source.onended = () => {
            this.activeAudioSources.delete(source);
            if (this.activeAudioSources.size === 0) {
                this.events.onAudioLevel(0);
            }
        };
    }

    private clearOutputPlayback(): void {
        this.activeAudioSources.forEach((src) => {
            try {
                src.stop();
            } catch {}
        });
        this.activeAudioSources.clear();
        if (this.outputAudioCtx) {
            this.nextPlaybackTime = this.outputAudioCtx.currentTime;
        }
    }

    public sendTextTurn(text: string): boolean {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !text.trim()) {
            return false;
        }
        this.ws.send(JSON.stringify({ type: 'text', text: text.trim() }));
        return true;
    }

    private cleanupAudio(): void {
        this.clearOutputPlayback();

        if (this.processorNode) {
            try { this.processorNode.disconnect(); } catch {}
            this.processorNode.onaudioprocess = null;
            this.processorNode = null;
        }
        if (this.sourceNode) {
            try { this.sourceNode.disconnect(); } catch {}
            this.sourceNode = null;
        }
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach((t) => {
                try { t.stop(); } catch {}
            });
            this.mediaStream = null;
        }
        if (this.inputAudioCtx) {
            this.inputAudioCtx.close().catch(() => {});
            this.inputAudioCtx = null;
        }
        if (this.outputAudioCtx) {
            this.outputAudioCtx.close().catch(() => {});
            this.outputAudioCtx = null;
        }
        this.events.onAudioLevel(0);
    }

    disconnect(): void {
        this.manualDisconnect = true;
        if (this.ws) {
            try {
                if (this.ws.readyState === WebSocket.OPEN) {
                    this.ws.send(JSON.stringify({ type: 'stop' }));
                }
                this.ws.close();
            } catch {}
            this.ws = null;
        }
        this.cleanupAudio();
        this.events.onStatusChange('disconnected');
    }
}
