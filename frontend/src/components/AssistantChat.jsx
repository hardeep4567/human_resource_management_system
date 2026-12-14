import { useEffect, useRef, useState } from 'react';
import { Bot, LoaderCircle, MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { sendAssistantChat } from '../services/api';

const greeting = {
  role: 'assistant',
  content: 'Hi! I’m your HRMS assistant. Ask me how to use the workspace or about common HR topics.',
};

const suggestions = [
  'How do I apply for leave?',
  'How do I check in?',
  'What can I do in this workspace?',
];

export default function AssistantChat({ isPublic }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([greeting]);
  const [draft, setDraft] = useState('');
  const [pendingText, setPendingText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const transcriptRef = useRef(null);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pendingText, error, open]);

  const sendMessage = async (value = draft) => {
    const content = value.trim();
    if (!content || sending) return;

    setSending(true);
    setPendingText(content);
    setError('');

    try {
      const history = messages
        .filter((message) => message !== greeting)
        .map(({ role, content: messageContent }) => ({ role, content: messageContent }));
      const response = await sendAssistantChat(
        { messages: [...history, { role: 'user', content }] },
        { isPublic },
      );
      setMessages((current) => [
        ...current,
        { role: 'user', content },
        { role: 'assistant', content: response.reply },
      ]);
      setDraft('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The assistant could not reply. Please try again.');
    } finally {
      setPendingText('');
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([greeting]);
    setDraft('');
    setError('');
  };

  return (
    <div className="assistant-chat">
      {open && (
        <section className="assistant-chat-panel" role="dialog" aria-label="HRMS chat assistant">
          <header className="assistant-chat-header">
            <div className="assistant-chat-avatar"><Bot size={19} /></div>
            <div className="assistant-chat-title">
              <strong>HRMS Assistant</strong>
              <span><i /> Ready to help</span>
            </div>
            <button type="button" className="assistant-chat-icon" aria-label="Start a new chat" onClick={resetChat}>
              <RotateCcw size={16} />
            </button>
            <button type="button" className="assistant-chat-icon" aria-label="Close chat" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </header>

          <div className="assistant-chat-transcript" ref={transcriptRef} aria-live="polite">
            {messages.map((message, index) => (
              <div className={`assistant-chat-message ${message.role}`} key={`${index}-${message.role}`}>
                {message.content}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="assistant-chat-suggestions">
                <span><Sparkles size={13} /> Try asking</span>
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" disabled={sending} onClick={() => sendMessage(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {pendingText && <div className="assistant-chat-message user">{pendingText}</div>}
            {sending && (
              <div className="assistant-chat-typing" aria-label="Assistant is replying">
                <LoaderCircle size={15} /> Thinking…
              </div>
            )}
            {error && <p className="assistant-chat-error" role="alert">{error}</p>}
          </div>

          <form
            className="assistant-chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <input
              aria-label="Message the HRMS assistant"
              maxLength={2000}
              placeholder="Ask a question…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={sending}
            />
            <button type="submit" aria-label="Send message" disabled={sending || !draft.trim()}>
              <Send size={17} />
            </button>
          </form>
          <p className="assistant-chat-disclaimer">The assistant can’t access your HR records or company policies.</p>
        </section>
      )}
      <button
        type="button"
        className={`assistant-chat-toggle ${open ? 'is-open' : ''}`}
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X size={21} /> : <><MessageCircle size={20} /><span>Chat with us</span></>}
      </button>
    </div>
  );
}
