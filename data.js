const now = new Date();
const offsetDays = (days) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString();
};

window.appState = {
    role: "admin",
    region: "All",
    searchQuery: "",
    notifications: 0,
    aiInsights: 0,
    alertHistory: [],
    
    updates: [
        { id: 1, title: "OSHA Part 1910 Amendment", desc: "Mandatory reporting updates for general industry workplace safety protocols. Enforces monthly logging instead of quarterly.", region: "Global", dept: "HR", risk: "high", time: "2 hours ago", deadline: offsetDays(4), workflow: "Pending" },
        { id: 2, title: "GDPR Section 14 Privacy Mandate", desc: "Requirement to provide explicit consent logs tracking for all EU citizen data processing pipelines to avoid Tier 2 fines.", region: "EU", dept: "IT", risk: "critical", time: "5 hours ago", deadline: offsetDays(2), workflow: "In Progress" },
        { id: 3, title: "FinCEN AML Reporting Threshold", desc: "Adjusts the minimum automated transaction threshold requiring automated compliance flagging from $10k to $8.5k.", region: "USA", dept: "Finance", risk: "medium", time: "1 day ago", deadline: offsetDays(12), workflow: "Pending" },
        { id: 4, title: "Supply Chain Due Diligence Act", desc: "Strict liability enforced for core Tier-1 vendor compliance failures regarding modern labor tracking.", region: "Global", dept: "Operations", risk: "high", time: "2 days ago", deadline: offsetDays(-1), workflow: "Completed" }
    ],
    
    policies: [
        { id: 101, title: "Global Data Privacy Policy (IT-001)", desc: "1. Explicit user consent required.\n2. 30-day data retention standard.\n3. Encryption at rest enforcement.", relatedReg: "GDPR Section 14 Privacy Mandate", region: "EU", updated: false },
        { id: 102, title: "Workplace Health & Safety Manual (HR-004)", desc: "1. Quarterly OSHA compliance logging.\n2. Supervisor incident reporting.\n3. Mandatory hazard reviews.", relatedReg: "OSHA Part 1910", region: "Global", updated: false },
        { id: 103, title: "Anti-Money Laundering Framework (FIN-009)", desc: "1. Automated checks on large fund transfers.\n2. KYC checks upon registration.\n3. IRS & FinCEN automated hooks.", relatedReg: "FinCEN AML Act", region: "USA", updated: false }
    ],
    
    regulations: [
        { id: "reg-kyc", title: "Global KYC Banking Rules", authority: "Financial Action Task Force (FATF)", desc: "Standardized identity verification logic across all digital banking endpoints requiring periodic credential refreshes.", region: "Global" },
        { id: "reg-gdpr", title: "General Data Protection Legislation", authority: "EU Data Protection Board", desc: "Protects EU citizens from unconsented digital profiling and mandates explicit data control to the user.", region: "EU" },
        { id: "reg-osha", title: "Occupational Safety Standard", authority: "Occupational Safety and Health Administration", desc: "Federal requirement ensuring employers provide a healthy worksite free from recognized hazards.", region: "USA" }
    ],
    
    integrations: {
        hris: { name: "Workday HRIS", status: "Syncing", sync: "Just now", icon: "fa-users", id: "HR" },
        erp: { name: "SAP ERP", status: "Online", sync: "15 mins ago", icon: "fa-server", id: "Finance" },
        ops: { name: "ServiceNow", status: "Warning", sync: "2 hours ago", icon: "fa-building", id: "IT" }
    },
    
    auditLog: [
        { timestamp: "08:15 AM " + now.toLocaleDateString(), event: "System Startup Diagnostics", dept: "IT", region: "Global", action: "Automated Check Complete", status: "Resolved" },
        { timestamp: "09:30 AM " + now.toLocaleDateString(), event: "GDPR Section 14 Analysis Phase", dept: "IT", region: "EU", action: "AI Scan Executed", status: "Pending" },
        { timestamp: "11:00 AM " + now.toLocaleDateString(), event: "OSHA Training Framework Dispatched", dept: "HR", region: "USA", action: "Compliance Document Verified", status: "Resolved" }
    ]
};
