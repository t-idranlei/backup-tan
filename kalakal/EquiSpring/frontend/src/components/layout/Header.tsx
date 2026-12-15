import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Notifications from '../common/Notifications';

interface HeaderProps {
    onSearch?: (query: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onSearch }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const { admin } = useAuth();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (onSearch) {
            onSearch(searchQuery);
        }
    };

    return (
        <header className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
                <form onSubmit={handleSearch} className="flex-1 max-w-md">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <Search className="w-4 h-4 text-gray-400" strokeWidth={2} />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search employees by name or EID..."
                            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                        />
                    </div>
                </form>

                <div className="flex items-center gap-4">

                    <Notifications />

                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-primary">
                                {admin?.username?.charAt(0).toUpperCase() || 'A'}
                            </span>
                        </div>
                        <span className="text-sm font-medium text-gray-700 hidden sm:block">
                            {admin?.username || 'Admin'}
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;