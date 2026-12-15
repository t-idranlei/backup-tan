import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Printer, Clock, Archive } from 'lucide-react';
import { getEmployees } from '../../api/employees';
import { type Employee } from '../../api/employees';

interface Notification {
    id: string;
    type: 'pending' | 'archived' | 'print_ready';
    title: string;
    description: string;
    timestamp: Date;
    read: boolean;
    link?: string;
}

const Notifications: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        try {
            const response = await getEmployees({ limit: 1000 });
            const employees = response.data.employees || [];

            const pending = employees.filter((e: Employee) => e.status === 'pending');
            const archived = employees.filter((e: Employee) => e.status === 'archived');

            const newNotifications: Notification[] = [];

            // Pending notifications
            if (pending.length > 0) {
                newNotifications.push({
                    id: 'pending-1',
                    type: 'pending',
                    title: `${pending.length} IDs waiting to print`,
                    description: `There ${pending.length === 1 ? 'is' : 'are'} ${pending.length} pending ID${pending.length > 1 ? 's' : ''} in queue.`,
                    timestamp: new Date(),
                    read: false,
                    link: '/print-queue',
                });
            }

            // Archived notifications
            if (archived.length > 0) {
                newNotifications.push({
                    id: 'archived-1',
                    type: 'archived',
                    title: `${archived.length} archived records`,
                    description: `${archived.length} temporary ID${archived.length > 1 ? 's have' : ' has'} been archived.`,
                    timestamp: new Date(),
                    read: false,
                    link: '/archived',
                });
            }

            // Print ready (if pending > 0)
            if (pending.length > 0) {
                newNotifications.push({
                    id: 'print-1',
                    type: 'print_ready',
                    title: 'Print ready',
                    description: `${pending.length} ID${pending.length > 1 ? 's are' : ' is'} ready to print.`,
                    timestamp: new Date(),
                    read: false,
                    link: '/print-queue',
                });
            }

            setNotifications(newNotifications);
            setUnreadCount(newNotifications.filter(n => !n.read).length);

        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    const markAsRead = (id: string) => {
        setNotifications(prev =>
            prev.map(n => n.id === id ? { ...n, read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
    };

    const markAllAsRead = () => {
        setNotifications(prev =>
            prev.map(n => ({ ...n, read: true }))
        );
        setUnreadCount(0);
    };

    const handleNotificationClick = (notification: Notification) => {
        markAsRead(notification.id);
        setIsOpen(false);
        if (notification.link) {
            navigate(notification.link);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'pending':
                return <Clock className="w-4 h-4 text-yellow-500" strokeWidth={2} />;
            case 'archived':
                return <Archive className="w-4 h-4 text-gray-500" strokeWidth={2} />;
            case 'print_ready':
                return <Printer className="w-4 h-4 text-primary" strokeWidth={2} />;
            default:
                return <Bell className="w-4 h-4 text-gray-500" strokeWidth={2} />;
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Bell Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
            >
                <Bell className="w-5 h-5" strokeWidth={2} />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 text-[10px] font-medium text-white bg-red-500 rounded-full">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden z-50">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <h3 className="text-sm font-semibold text-gray-800">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="text-xs text-primary hover:text-primary-dark transition-colors"
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    {/* List */}
                    <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="text-center py-8">
                                <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" strokeWidth={1.5} />
                                <p className="text-sm text-gray-400">No notifications</p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`flex items-start gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-50 last:border-0 ${
                                        !notification.read ? 'bg-blue-50/50' : ''
                                    }`}
                                >
                                    <div className="flex-shrink-0 mt-0.5">
                                        {getIcon(notification.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-medium ${!notification.read ? 'text-gray-800' : 'text-gray-600'}`}>
                                            {notification.title}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {notification.description}
                                        </p>
                                    </div>
                                    {!notification.read && (
                                        <div className="flex-shrink-0 w-2 h-2 bg-primary rounded-full mt-1.5"></div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    navigate('/notifications');
                                }}
                                className="w-full text-center text-xs text-gray-500 hover:text-primary transition-colors"
                            >
                                View all notifications
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Notifications;