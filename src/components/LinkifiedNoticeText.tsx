import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink, Video } from 'lucide-react';
import {
  extractConnectJoinUrlFromText,
  extractConnectMeetingIdFromText,
  extractFirstHttpUrlFromText,
} from '../lib/connectHelpers';

const URL_SPLIT_REGEX = /(https?:\/\/[^\s<>"'|)\]]+)/gi;

function splitTrailingPunctuation(rawUrl: string): { url: string; trailing: string } {
  const match = rawUrl.match(/^(.*?)([.,;:!?]+)$/);
  if (match && match[1]) {
    return { url: match[1], trailing: match[2] };
  }
  return { url: rawUrl, trailing: '' };
}

export function LinkifiedNoticeText({
  text,
  className = '',
  onJoinConnectMeeting,
}: {
  text: string;
  className?: string;
  onJoinConnectMeeting?: (meetingId: string) => void;
}) {
  if (!text) return null;
  const parts = text.split(URL_SPLIT_REGEX);
  const nodes: ReactNode[] = parts.map((part, idx) => {
    if (!/^https?:\/\//i.test(part)) {
      return <Fragment key={`t_${idx}`}>{part}</Fragment>;
    }
    const { url, trailing } = splitTrailingPunctuation(part);
    const connectMeetingId = extractConnectMeetingIdFromText(url);
    return (
      <Fragment key={`u_${idx}`}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (connectMeetingId && onJoinConnectMeeting) {
              e.preventDefault();
              onJoinConnectMeeting(connectMeetingId);
            }
          }}
          className="underline font-semibold text-[#0E6B38] dark:text-[#6EE7A0] hover:opacity-80 break-all"
        >
          {url}
        </a>
        {trailing}
      </Fragment>
    );
  });

  return <p className={className}>{nodes}</p>;
}

export function NoticeMeetingLinkBar({
  text,
  onJoinConnectMeeting,
  compact = false,
}: {
  text: string;
  onJoinConnectMeeting?: (meetingId: string) => void;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const connectMeetingId = extractConnectMeetingIdFromText(text);
  const connectJoinUrl = extractConnectJoinUrlFromText(text);
  const fallbackMeetUrl = !connectJoinUrl
    ? (() => {
        const firstUrl = extractFirstHttpUrlFromText(text);
        return firstUrl && /meet\.google\.com/i.test(firstUrl) ? firstUrl : null;
      })()
    : null;

  const targetUrl = connectJoinUrl || fallbackMeetUrl;
  if (!targetUrl) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older Android WebViews
      try {
        const el = document.createElement('textarea');
        el.value = targetUrl;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.focus();
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore copy error
      }
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 ${
        compact ? 'p-2' : 'p-2.5'
      }`}
    >
      {connectMeetingId && onJoinConnectMeeting ? (
        <button
          type="button"
          onClick={() => onJoinConnectMeeting(connectMeetingId)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E6B38] hover:bg-[#0B572D] text-white text-[11px] font-bold cursor-pointer"
        >
          <Video className="w-3.5 h-3.5" />
          Join Meeting Room
        </button>
      ) : (
        <a
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E6B38] hover:bg-[#0B572D] text-white text-[11px] font-bold"
        >
          <Video className="w-3.5 h-3.5" />
          {connectMeetingId ? 'Open Meeting Link' : 'Join Google Meet'}
          <ExternalLink className="w-3 h-3" />
        </a>
      )}

      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0E6B38]/40 bg-white dark:bg-[#132018] text-[#0E6B38] dark:text-[#6EE7A0] text-[11px] font-semibold hover:bg-emerald-50 cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Link Copied' : 'Copy Link'}
      </button>

      {!compact && (
        <a
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (connectMeetingId && onJoinConnectMeeting) {
              e.preventDefault();
              onJoinConnectMeeting(connectMeetingId);
            }
          }}
          className="text-[11px] font-mono text-[#0E6B38] dark:text-[#6EE7A0] underline break-all"
        >
          {targetUrl}
        </a>
      )}
    </div>
  );
}
