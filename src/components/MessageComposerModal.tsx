"use client";

import { useEffect, useRef, useState } from "react";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

type Channel = "whatsapp" | "email";

export default function MessageComposerModal({
  channel,
  leadId,
  appointmentId,
  recipientLabel,
  onClose,
  onSent,
}: {
  channel: Channel;
  leadId: string;
  appointmentId?: string;
  recipientLabel: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const [message, setMessage] = useState("");
  const [generating, setGenerating] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function generate() {
    setGenerating(true);
    setError("");
    const res = await fetch("/api/generate-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: channel, leadId, appointmentId }),
    });
    const data = await res.json();
    if (data.error) setError(data.error);
    else setMessage(data.message);
    setGenerating(false);
  }

  async function send() {
    setSending(true);
    setError("");
    const endpoint = channel === "whatsapp" ? "/api/send-whatsapp" : "/api/send-appointment-reminder";
    const body = channel === "whatsapp" ? { leadId, message } : { appointmentId, message };
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSending(false);
    if (data.error) setError(data.error);
    else { onSent(); onClose(); }
  }

  useEffect(() => { generate(); }, []);

  if (channel === "whatsapp") {
    return <WhatsAppPhoneModal
      recipientLabel={recipientLabel}
      message={message}
      setMessage={setMessage}
      generating={generating}
      sending={sending}
      error={error}
      onClose={onClose}
      onSend={send}
      onRegenerate={generate}
      textareaRef={textareaRef}
    />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-modal-backdrop" onClick={onClose} />
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg mx-4 animate-modal-panel">
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white flex-shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Compose Email</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">To: {recipientLabel}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="ml-auto text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-4">
          {generating ? (
            <div className="flex items-center gap-3 py-8 justify-center text-slate-400">
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span className="text-sm">Generating message...</span>
            </div>
          ) : (
            <>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Message — edit before sending</label>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={8}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-gray-900 outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </>
          )}
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        </div>
        <div className="flex items-center gap-3 px-6 pb-6">
          <button type="button" onClick={generate} disabled={generating || sending}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 transition disabled:opacity-50">
            Regenerate
          </button>
          <div className="flex-1" />
          <button type="button" onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
            Cancel
          </button>
          <button type="button" onClick={send} disabled={generating || sending || !message.trim()}
            className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold bg-blue-600 hover:bg-blue-700 transition disabled:opacity-50">
            {sending ? "Sending..." : "Send Email"}
          </button>
        </div>
      </div>
    </div>
  );
}

function WhatsAppPhoneModal({
  recipientLabel,
  message,
  setMessage,
  generating,
  sending,
  error,
  onClose,
  onSend,
  onRegenerate,
  textareaRef,
}: {
  recipientLabel: string;
  message: string;
  setMessage: (v: string) => void;
  generating: boolean;
  sending: boolean;
  error: string;
  onClose: () => void;
  onSend: () => void;
  onRegenerate: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const contactName = recipientLabel.split("(")[0].trim();
  const [clockTime, setClockTime] = useState(() =>
    new Date().toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setClockTime(new Date().toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" }));
    }, 10000);
    return () => clearInterval(interval);
  }, []);
  const bubbleRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [savedCursor, setSavedCursor] = useState<number | null>(null);

  // Keep textarea height in sync with content whenever message changes
  // (covers both AI generation and manual typing)
  useEffect(() => {
    if (bubbleRef.current) {
      bubbleRef.current.style.height = "auto";
      bubbleRef.current.style.height = bubbleRef.current.scrollHeight + "px";
    }
  }, [message]);

  useEffect(() => {
    if (!showEmoji) return;
    function handleClickOutside(e: MouseEvent) {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showEmoji]);


  function handleBubbleBlur() {
    if (bubbleRef.current) setSavedCursor(bubbleRef.current.selectionStart);
  }

  function insertEmoji(emoji: string) {
    const pos = savedCursor ?? (message?.length ?? 0);
    const next = (message ?? "").slice(0, pos) + emoji + (message ?? "").slice(pos);
    setMessage(next);
    setShowEmoji(false);
    const newPos = pos + emoji.length;
    setTimeout(() => {
      bubbleRef.current?.focus();
      bubbleRef.current?.setSelectionRange(newPos, newPos);
      setSavedCursor(newPos);
    }, 0);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-modal-backdrop" onClick={onClose} />

      <div className="relative flex flex-col items-center gap-4 animate-modal-panel">

        {/* Phone shell */}
        <div className="relative w-[340px] bg-[#1a1a1a] rounded-[44px] p-[10px] shadow-2xl shadow-black/60 border border-[#333]">

          {/* Side buttons (decorative) */}
          <div className="absolute -right-[3px] top-24 w-[3px] h-12 bg-[#2a2a2a] rounded-l-sm" />
          <div className="absolute -left-[3px] top-20 w-[3px] h-8 bg-[#2a2a2a] rounded-r-sm" />
          <div className="absolute -left-[3px] top-32 w-[3px] h-8 bg-[#2a2a2a] rounded-r-sm" />
          <div className="absolute -left-[3px] top-44 w-[3px] h-8 bg-[#2a2a2a] rounded-r-sm" />

          {/* Screen */}
          <div className="relative bg-[#E5DDD5] rounded-[36px] overflow-hidden flex flex-col" style={{ height: 600 }}>

            {/* Status bar */}
            <div className="bg-[#075E54] px-5 pt-3 pb-1 flex items-center justify-between">
              <span className="text-white text-[11px] font-semibold">{clockTime}</span>
              <div className="w-16 h-4 bg-[#1a1a1a] rounded-full mx-auto" />
              <div className="flex items-center gap-1">
                <svg className="w-3 h-3 text-white fill-current" viewBox="0 0 24 24"><path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01"/></svg>
                <svg className="w-3 h-3 text-white fill-current" viewBox="0 0 24 24"><rect x="1" y="6" width="3" height="12" rx="1"/><rect x="6" y="4" width="3" height="14" rx="1" opacity=".7"/><rect x="11" y="2" width="3" height="16" rx="1" opacity=".5"/><rect x="16" y="1" width="3" height="18" rx="1" opacity=".3"/></svg>
                <svg className="w-4 h-3 text-white" viewBox="0 0 24 12" fill="none"><rect x="0.5" y="0.5" width="19" height="11" rx="2.5" stroke="currentColor"/><path d="M21 4v4a2 2 0 000-4z" fill="currentColor"/><rect x="2" y="2" width="14" height="8" rx="1" fill="currentColor"/></svg>
              </div>
            </div>

            {/* WhatsApp header */}
            <div className="bg-[#075E54] px-3 pb-3 flex items-center gap-3">
              <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="w-9 h-9 rounded-full bg-[#25D366] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {contactName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold text-sm leading-tight truncate">{contactName}</p>
                <p className="text-white/60 text-[11px]">online</p>
              </div>
              <div className="flex items-center gap-4 text-white/80">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
                </svg>
              </div>
            </div>

            {/* Chat area — bubble sits at the bottom, empty space above */}
            <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col justify-end"
              style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' opacity='0.04'%3E%3Ccircle cx='40' cy='40' r='30' fill='none' stroke='%23000' stroke-width='1'/%3E%3C/svg%3E\")" }}>
              {generating ? (
                <div className="flex justify-center items-center py-8">
                  <div className="bg-white rounded-xl px-4 py-2 shadow-sm flex items-center gap-2 text-slate-500 text-xs">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                    Generating message...
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <div className="bg-[#DCF8C6] rounded-2xl rounded-tr-sm px-3 pt-2 pb-1 max-w-[85%] min-w-[75%] shadow-sm">
                    <textarea
                      ref={bubbleRef}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onBlur={handleBubbleBlur}
                      disabled={generating}
                      rows={1}
                      className="w-full bg-transparent resize-none outline-none text-[13px] text-[#1a1a1a] leading-relaxed block"
                      style={{ height: "auto", overflow: "hidden" }}
                    />
                    <div className="flex items-center justify-end gap-1 mt-0.5 mb-0.5">
                      <span className="text-[10px] text-[#667781]">{clockTime}</span>
                      <svg className="w-4 h-3 text-[#53bdeb]" viewBox="0 0 16 11" fill="currentColor">
                        <path d="M11.071.653a.75.75 0 011.06 1.06L6.243 7.6a.75.75 0 01-1.06 0L3.121 5.537a.75.75 0 111.06-1.06L5.712 6.01 11.07.653zm2.122 0a.75.75 0 011.06 1.06L8.365 7.6a.75.75 0 01-1.06 0 .75.75 0 010-1.06l4.888-5.887z"/>
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Full emoji picker — overlaid inside the phone screen above the bottom bar */}
            {showEmoji && (
              <div ref={emojiPickerRef} className="absolute inset-x-0 bottom-[56px] z-20">
                <Picker
                  data={data}
                  onEmojiSelect={(emoji: { native: string }) => insertEmoji(emoji.native)}
                  theme="light"
                  previewPosition="none"
                  skinTonePosition="none"
                  navPosition="top"
                  perLine={9}
                  emojiSize={22}
                  emojiButtonSize={30}
                />
              </div>
            )}

            {/* Input bar */}
            <div className="bg-[#F0F2F5] px-2 py-2 flex items-center gap-2">
              <div className="flex-1 bg-white rounded-3xl flex items-center px-4 py-2.5 gap-2 min-h-[40px]">
                <button
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); setShowEmoji((v) => !v); }}
                  className="flex-shrink-0 hover:opacity-70 transition"
                  aria-label="Emoji picker"
                >
                  <svg className="w-5 h-5 text-[#8696A0]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>
                <span className="flex-1 text-[13px] text-[#8696A0] select-none">Tap 😊 to add emoji</span>
                <svg className="w-5 h-5 text-[#8696A0] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </div>
              <button
                type="button"
                onClick={onSend}
                disabled={generating || sending || !message.trim()}
                className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0 shadow transition hover:bg-[#1ebe5b] disabled:opacity-50"
                aria-label="Send WhatsApp"
              >
                {sending ? (
                  <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                ) : (
                  <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                  </svg>
                )}
              </button>
            </div>

            {/* Home bar */}
            <div className="bg-white py-2 flex justify-center">
              <div className="w-24 h-1 bg-[#1a1a1a] rounded-full opacity-20" />
            </div>
          </div>
        </div>

        {/* Controls below phone */}
        <div className="flex items-center gap-3">
          <button type="button" onClick={onRegenerate} disabled={generating || sending}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition disabled:opacity-50 backdrop-blur-sm">
            ↺ Regenerate
          </button>
          <button type="button" onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition backdrop-blur-sm">
            Cancel
          </button>
        </div>

        {error && (
          <p className="text-red-400 text-sm bg-black/40 px-4 py-2 rounded-xl backdrop-blur-sm">{error}</p>
        )}
      </div>
    </div>
  );
}
