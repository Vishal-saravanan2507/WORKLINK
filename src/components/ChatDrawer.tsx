import { useState } from 'react';
import { Phone, Send, Share2, ShieldAlert, X } from 'lucide-react';
import { api } from '../services/api';
import type { ServiceRequest, User } from '../types';

interface ChatDrawerProps {
  request: ServiceRequest;
  currentUser: User;
  otherUser: User | null;
  onClose: () => void;
}

const QUICK_REPLIES = [
  'I am on the way now.',
  'Please share a nearby landmark.',
  'Reached the main gate.',
  'Ok, thank you!',
];

export function ChatDrawer({ request, currentUser, otherUser, onClose }: ChatDrawerProps) {
  const [text, setText] = useState('');
  const [showCallBox, setShowCallBox] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSaved, setReportSaved] = useState(false);

  const messages = api.getMessages(request.id);

  const handleSend = (msgText?: string) => {
    const val = (msgText ?? text).trim();
    if (!val) return;
    api.sendMessage(request.id, currentUser.id, val);
    if (!msgText) setText('');
  };

  const handleShareTrip = async () => {
    const summary = `WorkLink Booking #${request.id.slice(-4)} · ${request.category} · ${
      otherUser?.name ?? 'Technician'
    } (${otherUser?.phone ?? 'N/A'}) · Status: ${request.status} · Location: ${request.area}`;
    try {
      await navigator.clipboard.writeText(summary);
      setShareNote('Booking & safety details copied to clipboard.');
    } catch {
      setShareNote(summary);
    }
  };

  const handleReport = () => {
    if (!otherUser) return;
    api.submitReport(currentUser.id, otherUser.id, request.id, reportReason);
    setReportSaved(true);
    setShowReportBox(false);
    setReportReason('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Job communication and safety"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">
              {otherUser ? otherUser.name : 'Assigned Partner'}
            </h3>
            <p className="text-xs text-slate-500 truncate">
              {request.category} · {request.status}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCallBox((v) => !v)}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>Call</span>
            </button>
            <button
              type="button"
              onClick={handleShareTrip}
              title="Share booking details"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReportBox((v) => !v)}
              title="Report safety concern"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Inline Call / Share / Report panels */}
        {showCallBox && otherUser && (
          <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-900">Direct Phone Contact</p>
              <p className="text-sm font-bold font-mono-num text-emerald-800">{otherUser.phone}</p>
            </div>
            <a
              href={`tel:${otherUser.phone}`}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              Dial Now
            </a>
          </div>
        )}

        {shareNote && (
          <div className="px-5 py-2.5 bg-sky-50 border-b border-sky-200 text-xs text-sky-900 flex items-center justify-between gap-2">
            <span>{shareNote}</span>
            <button
              type="button"
              onClick={() => setShareNote(null)}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {reportSaved && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
            Report submitted to WorkLink Safety Team for review.
          </div>
        )}

        {showReportBox && (
          <div className="p-4 bg-rose-50 border-b border-rose-200 space-y-2">
            <label className="block text-xs font-bold text-rose-900">
              Report an issue with this booking
            </label>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={2}
              placeholder="Describe safety concern, overcharging, or behavior..."
              className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportBox(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReport}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold"
              >
                Submit Report
              </button>
            </div>
          </div>
        )}

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-8">
              No messages yet. Say hello or share gate instructions.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === currentUser.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      mine
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-900 border border-slate-200'
                    }`}
                  >
                    <p>{m.text}</p>
                    <p
                      className={`mt-1 text-[10px] font-mono-num ${
                        mine ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {new Date(m.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Quick replies */}
        <div className="px-4 py-2 bg-white border-t border-slate-100 flex gap-2 overflow-x-auto">
          {QUICK_REPLIES.map((qr) => (
            <button
              key={qr}
              type="button"
              onClick={() => handleSend(qr)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium whitespace-nowrap shrink-0"
            >
              {qr}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="min-h-[44px] px-4 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-40 text-white font-semibold text-sm inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
