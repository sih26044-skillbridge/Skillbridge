import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Clock, Loader2 } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { notificationService } from '../services/notification.service';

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

export const AdminNotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async (cursor = null, append = false) => {
    try {
      const params = { limit: 50 };
      if (cursor) params.cursor = cursor;
      const result = await notificationService.getNotifications(params);
      setError('');
      setNotifications((current) =>
        append ? [...current, ...result.notifications] : result.notifications
      );
      setNextCursor(result.next_cursor);
      setHasMore(result.has_more);
    } catch (err) {
      console.error('[AdminNotifications] Failed to fetch notifications:', err);
      setError('Unable to load notifications. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (id) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, is_read: true } : notification
      )
    );
    try {
      await notificationService.markAsRead(id);
    } catch (err) {
      console.error('[AdminNotifications] Failed to mark notification as read:', err);
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, is_read: true }))
    );
    try {
      await notificationService.markAllAsRead();
    } catch (err) {
      console.error('[AdminNotifications] Failed to mark all notifications as read:', err);
      fetchNotifications();
    }
  };

  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  if (loading) {
    return <LoadingSpinner text="Loading platform notifications..." size="lg" />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <section className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Platform Notifications
          </h1>
          <p className="text-sm text-slate-600 dark:text-sky-200/80 mt-1">
            Important registration, job posting, and application activity.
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
              Important platform activity will appear here.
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
                  <div className="flex items-start gap-3">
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
                    <div className="shrink-0 flex flex-col items-end gap-2">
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
