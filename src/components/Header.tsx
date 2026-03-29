export function Header() {
    return (
        <header className="h-14 bg-white border-b border-skin-border px-4 flex items-center justify-between z-50 shrink-0 text-sm">
            {/* Left: Branding & Breadcrumbs */}
            <div className="flex items-center gap-4">
                {/* Logo Replacement */}
                <div className="font-serif text-lg font-bold text-atlas-green-dark tracking-tight flex items-center gap-2">
                    <svg className="w-6 h-6 text-atlas-green" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L2 9l10 7 10-7-10-7zm0 13l-10-7v9l10 7 10-7v-9l-10 7z" />
                    </svg>
                    MongoDB Atlas
                </div>

                {/* Separator / Breadcrumbs */}
                <div className="h-4 w-px bg-gray-300 mx-2" />

                {/* Org/Context Selectors */}
                <div className="flex items-center gap-2 text-skin-muted cursor-pointer hover:bg-gray-100 px-2 py-1 rounded transition-colors group">
                    <div className="flex flex-col text-xs leading-tight">
                        <span className="font-bold text-skin-base group-hover:text-atlas-green-dark">ORGANIZATION</span>
                        <span>Krishna's Org - 2024...</span>
                    </div>
                    <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>

                <div className="text-gray-300">/</div>

                <div className="flex items-center gap-2 text-skin-muted cursor-pointer hover:bg-gray-100 px-2 py-1 rounded transition-colors group">
                    <div className="flex flex-col text-xs leading-tight">
                        <span className="font-bold text-skin-base group-hover:text-atlas-green-dark">PROJECT</span>
                        <span>Project 0</span>
                    </div>
                    <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
            </div>

            {/* Right: Tools & User */}
            <div className="flex items-center gap-4 text-skin-muted">
                {/* Search */}
                <div className="relative hidden md:block group">
                    <input
                        type="text"
                        placeholder="Search..."
                        className="bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 text-sm w-64 focus:outline-none focus:border-atlas-green focus:ring-1 focus:ring-atlas-green transition-all"
                    />
                    <svg className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-atlas-green" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                </div>

                <div className="h-4 w-px bg-gray-300 mx-2" />

                <button className="hover:text-atlas-green transition-colors" title="Support">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </button>

                <button className="hover:text-atlas-green transition-colors" title="Notifications">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                </button>

                <button className="w-8 h-8 rounded-full bg-atlas-green text-white font-bold flex items-center justify-center text-xs hover:bg-atlas-green-dark transition-colors">
                    K
                </button>
            </div>
        </header>
    );
}
