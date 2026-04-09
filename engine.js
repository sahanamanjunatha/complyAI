class ComplianceEngine {
    constructor() {
        this.listeners = [];
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    notify() {
        this.listeners.forEach(cb => cb(window.appState));
    }

    simulateKYCRuleChange() {
        if (window.appState.eventSimulated) return null;

        // 1. Generate new critical update
        const newUpdate = {
            id: 4,
            title: "URGENT: KYC Validation Period Halved",
            desc: "Central Bank directive: KYC validation must now occur every 6 months (previously 1 year). Effective immediately.",
            risk: "critical",
            dept: "Finance",
            time: "Just now",
            isNew: true
        };
        window.appState.updates.unshift(newUpdate);

        // 2. Add to audit log
        window.appState.auditLog.unshift({
            timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toLocaleDateString(),
            event: "Directive Detected: KYC Period Halved",
            dept: "AI Monitor",
            action: "Pending Review",
            status: "Pending"
        });

        // 3. Update related regulation description slightly
        const regIndex = window.appState.regulations.findIndex(r => r.id === "reg-kyc");
        if (regIndex !== -1) {
            window.appState.regulations[regIndex].desc = "Requires regular validation of customer identification. Current validation period: 6 Months.";
            window.appState.regulations[regIndex].updated = true;
        }

        window.appState.eventSimulated = true;
        window.appState.notifications++;
        
        this.notify();
        return newUpdate;
    }

    generateImpactAnalysis() {
        return {
            title: "AI Impact Analysis: KYC Rule Change",
            affectedPolicy: "Customer Onboarding Policy",
            currentText: "Customer identity must be verified every 1 Year. Alerts sent 30 days before expiry.",
            suggestedText: "Customer identity must be verified every 6 Months. Alerts sent 30 days before expiry.",
            aiReasoning: "The Central Bank has reduced the KYC validation period from 1 year to 6 months. To remain compliant, the Customer Onboarding Policy must reflect this shorter interval to ensure accounts aren't frozen and compliance penalties aren't incurred.",
            departments: ["Finance", "Operations", "Compliance"],
            riskLevel: "Critical - Fines up to $50,000/day for non-compliance"
        };
    }
    
    applyPolicyUpdate() {
        // Resolve policy
        const polIndex = window.appState.policies.findIndex(p => p.id === "pol-2");
        if (polIndex !== -1) {
            window.appState.policies[polIndex].desc = "Customer identity must be verified every 6 Months. Alerts sent 30 days before expiry.";
            window.appState.policies[polIndex].updated = true;
        }
        
        // Resolve audit log
        window.appState.auditLog[0].action = "Policy Updated via AI Suggestion";
        window.appState.auditLog[0].status = "Resolved";
        
        // Neutralize the risk of the notification update
        const updateIndex = window.appState.updates.findIndex(u => u.id === 4);
        if(updateIndex !== -1) {
            window.appState.updates[updateIndex].risk = "medium";
            window.appState.updates[updateIndex].title = "RESOLVED: KYC Validation Period";
            window.appState.updates[updateIndex].isNew = false;
        }
        
        if(window.appState.notifications > 0) window.appState.notifications--;
        
        this.notify();
    }
}

window.complianceEngine = new ComplianceEngine();
