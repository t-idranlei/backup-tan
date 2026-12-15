import React from 'react';
import { Link } from '@inertiajs/react';

export default function Welcome() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="text-center">
                <h1 className="text-4xl font-bold text-blue-600 mb-4">
                    EquiSuite ERP
                </h1>
                <p className="text-gray-600 mb-6">
                    Enterprise Resource Planning System
                </p>
                <Link
                    href="/login"
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Login
                </Link>
            </div>
        </div>
    );
}