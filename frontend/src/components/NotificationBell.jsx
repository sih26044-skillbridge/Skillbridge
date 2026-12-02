import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, X, Clock, Loader2 } from 'lucide-react';
import { notificationService } from '../services/notification.service';
import { useAuth } from '../context/AuthContext';
import { NotificationIcon } from './NotificationIcon';

// ── Relative time helper ──
const relativeTime = (isoString) => {
  try {
    const d = new Date(isoString);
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
    return '';
  }
};

// ── Format time from ISO ──
const formatTime = (isoString) => {
  try {
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
};

// ── Polling interval for promptly reflecting recruiter status changes ──
const POLL_INTERVAL = 5000;

export const NotificationBell = () => {
  const { isRecruiter, isAdmin } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();

  // ── Fetch notifications from backend ──
  const fetchNotifications = useCallback(async () => {
    try {
      const [data, unreadData] = await Promise.all([
        notificationService.getNotifications(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(data);
      setUnreadCount(unreadData.unread_count);
      setError('');
    } catch (err) {
      console.error('[NotificationBell] Failed to fetch notifications:', err);
      setError('Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch unread count only (lightweight poll) ──
  const fetchUnreadCount = useCallback(async () => {
    try {
      const { unread_count } = await notificationService.getUnreadCount();
      setUnreadCount(unread_count);
    } catch (err) {
      console.error('[NotificationBell] Failed to refresh unread count:', err);
    }
  }, []);

  // ── Initial load ──
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // ── Poll unread count every 5 seconds ──
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUnreadCount();
      if (isOpen) {
        fetchNotifications();
      }
    }, POLL_INTERVAL);
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [fetchUnreadCount, fetchNotifications, isOpen]);

  // ── Re-fetch full list when dropdown opens ──
  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, fetchNotifications]);

  useEffect(() => {
    const refreshAfterRead = () => {
      fetchUnreadCount();
      if (isOpen) fetchNotifications();
    };
    window.addEventListener('skillbridge:notifications-changed', refreshAfterRead);
    return () =>
      window.removeEventListener('skillbridge:notifications-changed', refreshAfterRead);
  }, [fetchNotifications, fetchUnreadCount, isOpen]);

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

  // ── Mark single notification as read ──
  const markAsRead = async (id) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await notificationService.markAsRead(id);
    } catch (err) {
      console.error('[NotificationBell] Failed to mark as read:', err);
      // Revert on failure
      fetchNotifications();
    }
  };

  // ── Mark all as read ──
  const markAllAsRead = async () => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);

    try {
      await notificationService.markAllAsRead();
    } catch (err) {
      console.error('[NotificationBell] Failed to mark all as read:', err);
      fetchNotifications();
    }
  };

  // ── Handle notification click — mark as read + navigate ──
  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }
    if (notif.link_url) {
      setIsOpen(false);
      navigate(notif.link_url);
    }
  };

  return (
    <div className="relative">
      {/* ── Bell Button ── */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="notification-dropdown"
        className="relative p-2 rounded-xl text-[#0b1938] dark:text-cyan-200 hover:text-cyan-700 dark:hover:text-cyan-300 bg-white/75 dark:bg-[#0d1f49]/80 hover:bg-white dark:hover:bg-[#132b63] border border-sky-200/80 dark:border-cyan-500/30 shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications"
      >
        <Bell className="w-5 h-5" />

        {/* ── Unread badge ── */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-[#04122b] bg-gradient-to-r from-cyan-400 to-sky-400 rounded-full ring-2 ring-white dark:ring-[#07132f] shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Dropdown Panel ── */}
      {isOpen && (
        <div
          ref={dropdownRef}
          id="notification-dropdown"
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] bg-white/92 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-sky-200/80 dark:border-cyan-500/30 z-50 overflow-hidden"
          style={{
            animation: 'notifSlideDown 0.2s ease-out',
          }}
        >
          {/* ── Header ── */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-200/60 dark:border-cyan-500/20 bg-sky-50/50 dark:bg-[#0b1c45]/75">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#0b1938] dark:text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50 dark:border-cyan-400/40 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 px-2 py-1 rounded-lg transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  {isAdmin ? 'Mark All as Read' : 'Mark All Read'}
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-cyan-200 hover:bg-white/75 dark:hover:bg-[#12295c] transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ── Notification List ── */}
          {error && (
            <div role="alert" className="px-5 py-3 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-200">
              <span>{error} </span>
              <button
                type="button"
                onClick={fetchNotifications}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}
          <div className="max-h-[380px] overflow-y-auto overscroll-contain">
            {loading && notifications.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="w-8 h-8 text-cyan-500 mx-auto animate-spin" />
                <p className="text-xs text-slate-400">Loading notifications…</p>
              </div>
            ) : notifications.length === 0 && !error ? (
              <div className="py-12 text-center space-y-2">
                <Bell className="w-10 h-10 text-slate-300 dark:text-sky-700 mx-auto" />
                <p className="text-sm font-medium text-slate-600 dark:text-sky-200">No notifications</p>
                <p className="text-xs text-slate-400">You're all caught up!</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`group flex gap-3 px-5 py-3.5 border-b border-sky-100/70 dark:border-cyan-500/15 transition-colors cursor-pointer ${
                    notif.is_read
                      ? 'bg-transparent hover:bg-sky-50/60 dark:hover:bg-[#0e204b]/60'
                      : 'bg-cyan-500/8 dark:bg-cyan-500/12 hover:bg-cyan-500/15 dark:hover:bg-cyan-500/18'
                  }`}
                  onClick={() => handleNotificationClick(notif)}
                >
                  {/* Icon */}
                  <div
                    className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center mt-0.5 border ${
                      notif.is_read
                        ? 'glass-subtle text-slate-400'
                        : 'bg-cyan-500/15 border-cyan-400/55 dark:border-cyan-400/40 text-cyan-700 dark:text-cyan-300'
                    }`}
                  >
                    <NotificationIcon type={notif.type} icon={notif.icon} className="w-4 h-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-snug ${
                          notif.is_read
                            ? 'font-medium text-slate-600 dark:text-sky-200'
                            : 'font-bold text-[#0b1938] dark:text-white'
                        }`}
                      >
                        {notif.title}
                      </p>
                      {/* Unread dot */}
                      {!notif.is_read && (
                        <span className="shrink-0 w-2 h-2 mt-1 rounded-full bg-cyan-400" />
                      )}
                    </div>
                    <p
                      className={`text-[11px] text-slate-500 dark:text-sky-200/80 leading-relaxed mt-0.5 ${
                        notif.type === 'job_match' ? '' : 'line-clamp-2'
                      }`}
                    >
                      {notif.message}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {relativeTime(notif.created_at)} · {formatTime(notif.created_at)}
                      </span>
                      {!notif.is_read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          className="flex items-center gap-0.5 text-[10px] font-semibold text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded-md hover:bg-cyan-500/15 transition-all"
                          title="Mark as read"
                        >
                          <Check className="w-3 h-3" />
                          {isAdmin ? 'Mark as Read' : 'Read'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ── Footer ── */}
          <div className="px-5 py-3 border-t border-sky-200/60 dark:border-cyan-500/20 bg-sky-50/40 dark:bg-[#0b1c45]/75 space-y-1">
            <button
              onClick={() => {
                setIsOpen(false);
                navigate(
                  isAdmin
                    ? '/admin/notifications'
                    : isRecruiter
                      ? '/recruiter/notifications'
                      : '/student/notifications'
                );
              }}
              className="w-full text-center text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 py-1.5 rounded-xl transition-colors"
            >
              View All Notifications
            </button>
            {!isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(isRecruiter ? '/recruiter/jobs' : '/student/applications');
                }}
                className="w-full text-center text-[11px] font-medium text-slate-500 dark:text-sky-200/70 hover:text-cyan-700 dark:hover:text-cyan-300 py-1 rounded-xl transition-colors"
              >
                {isRecruiter ? 'View All Job Listings' : 'View All Applications'}
              </button>
            )}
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
