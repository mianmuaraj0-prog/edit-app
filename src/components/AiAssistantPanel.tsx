import React, { useState } from 'react';
import { Mic, MicOff, Send, Sparkles, Wand2 } from 'lucide-react';
import { AssistantChatItem } from '../types/editor';

interface AiAssistantPanelProps {
  messages: AssistantChatItem[];
  isProcessing: boolean;
  onSendCommand: (command: string) => void;
}

const QUICK_COMMANDS = [
  'Islamic reel bana do',
  'Funny reel bana do',
  'Breaking news reel bana do',
  'TikTok viral video bana do',
  'red banner bara karo',
  'caption yellow kar do',
  'music slow kar do',
  'Islamic style laga do',
  'Auto captions Urdu mein banao',
  'Pakistan cricket visuals lagao'
];

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  messages,
  isProcessing,
  onSendCommand
}) => {
  const [input, setInput] = useState('');
  const [voiceLang, setVoiceLang] = useState<'ur-PK' | 'en-US' | 'ar-SA'>('ur-PK');
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  const handleSubmit = (text?: string) => {
    const cmd = (text ?? input).trim();
    if (!cmd || isProcessing) return;
    if (!text) setInput('');
    onSendCommand(cmd);
  };

  const handleVoiceCommand = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus('Voice mic requires Chrome/Edge/Android Speech API — type your command below or tap any quick button!');
      return;
    }

    setVoiceStatus(null);
    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = false;
    setIsListening(true);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setVoiceStatus(`Heard: "${transcript}"`);
        onSendCommand(transcript);
      }
    };
    rec.onerror = () => {
      setVoiceStatus('Could not hear voice clearly or mic permission denied.');
      setIsListening(false);
    };
    rec.onend = () => setIsListening(false);
    rec.start();
  };

  return (
    <div className="tray-grid">
      {/* Left: Voice + Text Input + Quick Commands */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Wand2 size={16} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 15 }}>AI Assistant (Speak or Type)</h3>
          </div>
          <div className="wrap-row">
            {[
              { id: 'ur-PK' as const, label: 'Urdu / Roman' },
              { id: 'en-US' as const, label: 'English' },
              { id: 'ar-SA' as const, label: 'Arabic' }
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                className={`chip indigo ${voiceLang === l.id ? 'active' : ''}`}
                onClick={() => setVoiceLang(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
          <button
            type="button"
            className={`btn ${isListening ? 'btn-danger' : 'btn-secondary'}`}
            onClick={handleVoiceCommand}
            disabled={isProcessing}
            style={{ minHeight: 42, whiteSpace: 'nowrap' }}
          >
            {isListening ? <MicOff size={15} /> : <Mic size={15} />}
            {isListening ? 'Listening...' : 'Speak'}
          </button>

          <input
            type="text"
            className="input-field"
            placeholder='Try: "Islamic reel banao" or "Red frame lagao"...'
            value={input}
            dir="auto"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />

          <button
            type="button"
            className="btn btn-primary"
            disabled={!input.trim() || isProcessing}
            onClick={() => handleSubmit()}
            style={{ minHeight: 42 }}
          >
            <Send size={15} />
          </button>
        </div>

        {voiceStatus && (
          <div style={{ fontSize: 11, color: 'var(--cyan)' }}>{voiceStatus}</div>
        )}

        <div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>
            1-Tap Examples (Even Beginners Can Click Any):
          </div>
          <div className="wrap-row">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="chip"
                disabled={isProcessing}
                onClick={() => handleSubmit(cmd)}
              >
                <Sparkles size={11} style={{ color: 'var(--coral)' }} />
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Assistant Log */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ fontSize: 15 }}>Assistant Actions</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 195, overflowY: 'auto' }}>
          {messages.map((m) => (
            <div
              key={m.id}
              style={{
                padding: '8px 10px',
                borderRadius: 10,
                background: m.role === 'user' ? 'var(--indigo-soft)' : 'var(--surface-2)',
                border: m.role === 'user' ? '1px solid rgba(123,136,255,0.4)' : '1px solid var(--border)',
                alignSelf: m.role === 'user' ? 'flex-end' : 'stretch',
                maxWidth: m.role === 'user' ? '85%' : '100%'
              }}
            >
              <div style={{ fontSize: 12, fontWeight: m.role === 'user' ? 600 : 500 }} dir="auto">
                {m.text}
              </div>
              {m.actionsTaken && m.actionsTaken.length > 0 && (
                <div className="wrap-row" style={{ marginTop: 5 }}>
                  {m.actionsTaken.map((act, i) => (
                    <span key={i} className="badge" style={{ color: 'var(--safe)', background: 'var(--safe-soft)', fontSize: 10 }}>
                      ✓ {act}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
