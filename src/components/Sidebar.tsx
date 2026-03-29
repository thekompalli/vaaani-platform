


type NavItem = {
    label: string;
    active?: boolean;
    icon?: JSX.Element;
    subItems?: { label: string; active?: boolean }[];
};

export function Sidebar() {
    return (
        <aside className="w-64 bg-skin-bg border-r border-skin-border flex flex-col h-full text-sm font-sans shrink-0">
            {/* Scrollable Nav Area */}
            <div className="flex-1 overflow-y-auto py-6 px-0 custom-scrollbar">
                <NavGroup title="CONTEXT" items={[
                    { label: "Project Overview", active: true, icon: <OverviewIcon /> },
                ]} />

                <NavGroup title="DATABASE" items={[
                    { label: "Clusters", icon: <ClusterIcon /> },
                    { label: "Search & Vector Search", icon: <SearchIcon /> },
                    { label: "Data Explorer", icon: <DataIcon /> },
                    { label: "Backup", icon: <BackupIcon /> },
                ]} />

                <NavGroup title="STREAMING DATA" items={[
                    { label: "Stream Processing", icon: <StreamIcon /> },
                    { label: "Triggers", icon: <TriggersIcon /> },
                ]} />

                <NavGroup title="SERVICES" items={[
                    { label: "Migration" },
                    { label: "Data Federation" },
                    { label: "Visualization" },
                ]} />

                <NavGroup title="SECURITY" items={[
                    { label: "Security Quickstart" },
                    { label: "Project Identity & Access" },
                    { label: "Database & Network Access" },
                    { label: "Activity Feed" },
                ]} />
            </div>

            {/* Footer / Minimize */}
            <div className="p-4 border-t border-skin-border text-xs text-skin-muted text-center">
                System Status: <span className="text-atlas-green">All Good</span>
            </div>
        </aside>
    );
}

function NavGroup({ title, items }: { title: string; items: NavItem[] }) {
    return (
        <div className="mb-6">
            <h3 className="px-5 mb-2 text-[10px] font-bold text-atlas-green-dark uppercase tracking-wider">
                {title}
            </h3>
            <ul>
                {items.map((item, idx) => (
                    <li key={idx}>
                        <button
                            className={`w-full flex items-center gap-3 px-5 py-2 text-left transition-colors
              ${item.active
                                    ? "bg-atlas-green-light text-atlas-green-dark border-r-4 border-atlas-green"
                                    : "text-skin-base hover:bg-skin-hover text-skin-muted hover:text-skin-base"
                                }`}
                        >
                            {item.icon && <span className={`w-4 h-4 ${item.active ? "text-atlas-green" : "text-slate-400 group-hover:text-slate-600"}`}>{item.icon}</span>}
                            <span className="font-medium">{item.label}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// Simple Icons
const OverviewIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M9 3v18" />
    </svg>
);

const ClusterIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
);

const SearchIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const DataIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
    </svg>
);

const BackupIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <polyline points="16 11 18 13 22 9" />
    </svg>
);

const StreamIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
);

const TriggersIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
);
