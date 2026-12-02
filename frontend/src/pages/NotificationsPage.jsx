import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Clock, Loader2 } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { notificationService } from '../services/notification.service';
import { NotificationIcon } from '../components/NotificationIcon';
import { useAuth } from '../context/AuthContext';

const formatDateTime = (value) => {
  const date = new Date(value);
  return `${date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })} · ${date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })}`;
};

export const NotificationsPage = () => {
  const { isAdmin } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [hasLoadedOlder, setHasLoadedOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async (cursor = null, append = false, refresh = false) => {
    try {
      const params = { limit: 50 };
      if (cursor) params.cursor = cursor;
      const [result, unreadResult] = await Promise.all([
        notificationService.getNotifications(params),
        notificationService.getUnreadCount(),
      ]);
      setError('');
      setNotifications((current) => {
        if (append) {
          const existingIds = new Set(current.map((notification) => notification.id));
          return [
            ...current,
            ...result.notifications.filter((notification) => !existingIds.has(notification.id)),
          ];
        }
        if (refresh) {
          const freshIds = new Set(result.notifications.map((notification) => notification.id));
          return [
            ...result.notifications,
            ...current.filter((notification) => !freshIds.has(notification.id)),
          ];
        }
        return result.notifications;
      });
      setUnreadCount(unreadResult.unread_count);
      if (append) {
        setHasLoadedOlder(true);
      } else if (!refresh) {
        setHasLoadedOlder(false);
      }
      if (!refresh || !hasLoadedOlder) {
        setNextCursor(result.next_cursor);
        setHasMore(result.has_more);
      }
    } catch (err) {
      console.error('[Notifications] Failed to fetch notifications:', err);
      setError('Unable to load notifications. Please try again.');
    } finally {
      if (append) {
        setLoadingMore(false);
      } else {
        setLoading(false);
      }
    }
  }, [hasLoadedOlder]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications(null, false, true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = async (id) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, is_read: true } : notification
      )
    );
    setUnreadCount((current) => Math.max(0, current - 1));
    try {
      await notificationService.markAsRead(id);
    } catch (err) {
      console.error('[Notifications] Failed to mark notification as read:', err);
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, is_read: true }))
    );
    setUnreadCount(0);
    try {
      await notificationService.markAllAsRead();
    } catch (err) {
      console.error('[Notifications] Failed to mark all notifications as read:', err);
      fetchNotifications();
    }
  };

  if (loading) {
    return (
      <LoadingSpinner
        text={isAdmin ? 'Loading platform notifications...' : 'Loading notifications...'}
        size="lg"
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <section className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            {isAdmin ? 'Administration' : 'Notifications'}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {isAdmin ? 'Platform Notifications' : 'Your Notifications'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-sky-200/80 mt-1">
            {isAdmin
              ? 'Important registrations, job postings, and application activity.'
              : 'Updates about applications, job matches, and your account.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl btn-gradient text-sm font-semibold"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All as Read
          </button>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-300 bg-rose-50 text-sm text-rose-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchNotifications();
            }}
            className="mt-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <section className="glass-panel rounded-2xl overflow-hidden">
        {notifications.length === 0 && !error ? (
          <div className="py-16 text-center space-y-2">
            <Bell className="w-10 h-10 text-cyan-500 mx-auto" />
            <h2 className="text-sm font-semibold text-slate-800 dark:text-white">
              No platform notifications
            </h2>
            <p className="text-xs text-slate-500 dark:text-sky-200/70">
              {isAdmin
                ? 'Important platform activity will appear here.'
                : 'Application and job updates will appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sky-100/70 dark:divide-cyan-500/15">
            {notifications.map((notification) => {
              return (
                <article
                  key={notification.id}
                  className={`px-5 py-4 transition-colors hover:bg-white/50 dark:hover:bg-[#0e204b]/50 ${
                    notification.is_read ? '' : 'bg-cyan-500/5 dark:bg-cyan-500/8'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start gap-3">
                    <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border ${
                      notification.is_read
                        ? 'glass-subtle text-slate-400 border-sky-100 dark:border-cyan-500/15'
                        : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-400/50'
                    }`}>
                      <NotificationIcon
                        type={notification.type}
                        icon={notification.icon}
                        className="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <h2 className={`text-sm ${notification.is_read ? 'font-medium' : 'font-bold'}`}>
                          {notification.title}
                        </h2>
                        {!notification.is_read && (
                          <span className="mt-1.5 w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-sky-200/80">
                        {notification.message}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-sky-300/70">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTime(notification.created_at)}
                      </span>
                    </div>
                    <div className="w-full sm:w-auto shrink-0 flex flex-row sm:flex-col items-center sm:items-end justify-end gap-3">
                      {notification.link_url && (
                        <Link
                          to={notification.link_url}
                          onClick={() => {
                            if (!notification.is_read) markAsRead(notification.id);
                          }}
                          className="text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:underline"
                        >
                          View Activity
                        </Link>
                      )}
                      {!notification.is_read && (
                        <button
                          type="button"
                          onClick={() => markAsRead(notification.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:underline"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => {
              setLoadingMore(true);
              fetchNotifications(nextCursor, true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-card text-sm font-semibold text-cyan-800 dark:text-cyan-300 disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
            Load Older Notifications
          </button>
        </div>
      )}
    </div>
  );
};
