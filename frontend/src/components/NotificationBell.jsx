import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, CheckCheck, X, Clock, Briefcase, Sparkles, FileText, Send } from 'lucide-react';

// ── Sample notifications (replace with real data once backend API is ready) ──
const SAMPLE_NOTIFICATIONS = [
  {
    id: 1,
    title: 'Application Shortlisted',
    message: 'Your application for "Frontend Developer Intern" at TechCorp has been shortlisted. Prepare for the next round!',
    date: '2026-11-30',
    time: '10:35 AM',
    read: false,
    icon: 'briefcase',
  },
  {
    id: 2,
    title: 'New Job Match Found',
    message: 'A new opportunity "React Developer" at InnovateTech matches 92% of your skills. Check it out!',
    date: '2026-11-29',
    time: '03:12 PM',
    read: false,
    icon: 'sparkles',
  },
  {
    id: 3,
    title: 'Resume Parsed Successfully',
    message: 'Your resume "Resume_Nov2026.pdf" has been parsed. 12 skills were extracted and added to your profile.',
    date: '2026-11-28',
    time: '09:45 AM',
    read: false,
    icon: 'filetext',
  },
  {
    id: 4,
    title: 'Application Submitted',
    message: 'You successfully applied for "Full Stack Engineer" at CloudNine Solutions.',
    date: '2026-11-27',
    time: '02:20 PM',
    read: true,
    icon: 'send',
  },
  {
    id: 5,
    title: 'Profile Reminder',
    message: 'Complete your student profile to improve job match accuracy. Add your college, CGPA, and preferred role.',
    date: '2026-11-25',
    time: '11:00 AM',
    read: true,
    icon: 'clock',
  },
];

// ── Icon resolver ──
const NotificationIcon = ({ type, className }) => {
  const icons = {
    briefcase: Briefcase,
    sparkles: Sparkles,
    filetext: FileText,
    send: Send,
    clock: Clock,
  };
  const Icon = icons[type] || Bell;
  return <Icon className={className} />;
};

// ── Relative time helper ──
const relativeTime = (dateStr, timeStr) => {
  try {
    const d = new Date(`${dateStr} ${timeStr}`);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
};

export const NotificationBell = () => {
  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // ── Close on outside click ──
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Close on Escape key ──
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen]);

  // ── Actions ──
  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="relative">
      {/* ── Bell Button ── */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all focus:outline-none focus:ring-2 focus:ring-blue-200"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications"
      >
        <Bell className="w-5 h-5" />

        {/* ── Red unread badge ── */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-white shadow-sm animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Dropdown Panel ── */}
      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden"
          style={{
            animation: 'notifSlideDown 0.2s ease-out',
          }}
        >
          {/* ── Header ── */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-1 rounded-lg transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark All Read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ── Notification List ── */}
          <div className="max-h-[380px] overflow-y-auto overscroll-contain">
            {notifications.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Bell className="w-10 h-10 text-slate-200 mx-auto" />
                <p className="text-sm font-medium text-slate-500">No notifications</p>
                <p className="text-xs text-slate-400">You're all caught up!</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`group flex gap-3 px-5 py-3.5 border-b border-slate-50 transition-colors cursor-pointer ${
                    notif.read
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-blue-50/40 hover:bg-blue-50/70'
                  }`}
                  onClick={() => !notif.read && markAsRead(notif.id)}
                >
                  {/* Icon */}
                  <div
                    className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center mt-0.5 ${
                      notif.read
                        ? 'bg-slate-100 text-slate-400'
                        : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    <NotificationIcon type={notif.icon} className="w-4 h-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-snug ${
                          notif.read
                            ? 'font-medium text-slate-600'
                            : 'font-bold text-slate-900'
                        }`}
                      >
                        {notif.title}
                      </p>
                      {/* Unread dot */}
                      {!notif.read && (
                        <span className="shrink-0 w-2 h-2 mt-1 rounded-full bg-blue-500" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {relativeTime(notif.date, notif.time)} · {notif.time}
                      </span>
                      {!notif.read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 text-[10px] font-semibold text-blue-600 hover:text-blue-700 px-1.5 py-0.5 rounded-md hover:bg-blue-100 transition-all"
                          title="Mark as read"
                        >
                          <Check className="w-3 h-3" />
                          Read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ── Footer ── */}
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/80">
            <button
              onClick={() => {
                setIsOpen(false);
                // Future: navigate to a full notifications page
              }}
              className="w-full text-center text-xs font-semibold text-blue-600 hover:text-blue-700 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
            >
              View All Notifications
            </button>
          </div>
        </div>
      )}

      {/* ── Slide-down animation keyframes (injected once) ── */}
      <style>{`
        @keyframes notifSlideDown {
          from {
            opacity: 0;
            transform: translateY(-8px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
};

