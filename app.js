window.utils = {
    formatDateRelative: function(dateStr) {
        if(!dateStr) return "";
        const date = new Date(dateStr);
        const now = new Date();
        now.setHours(0,0,0,0);
        date.setHours(0,0,0,0);
        const diffDays = Math.round((date - now) / (1000 * 60 * 60 * 24));
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        const formattedDate = date.toLocaleDateString('en-US', options);
        if (diffDays === 0) return `Today (${formattedDate})`;
        if (diffDays === 1) return `Tomorrow (${formattedDate})`;
        if (diffDays === -1) return `Yesterday (${formattedDate})`;
        if (diffDays > 1) return `${diffDays} days left (${formattedDate})`;
        return `${Math.abs(diffDays)} days overdue (${formattedDate})`;
    },
    calculateProgress: function(dateStr) {
        if(!dateStr) return 100;
        const target = new Date(dateStr);
        const now = new Date();
        let created = new Date(target); created.setMonth(created.getMonth() - 1); 
        if (now > target) return 100;
        const percent = ((now - created) / (target - created)) * 100;
        return Math.max(5, Math.min(100, Math.round(percent)));
    }
};

window.appState.alertHistory = [];

document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const elements = {
        btnLogin: document.getElementById("btn-login"),
        loginOverlay: document.getElementById("login-overlay"),
        loginRole: document.getElementById("login-role"),
        appContainer: document.getElementById("app-container"),
        navItems: document.querySelectorAll(".nav-item"),
        views: document.querySelectorAll(".view"),
        roleSelect: document.getElementById("role-select"),
        regionSelect: document.getElementById("region-select"),
        searchInput: document.getElementById("global-search"),
        searchSuggestions: document.getElementById("search-suggestions"),
        btnSimulate: document.getElementById("btn-simulate-event"),
        notifBellIcon: document.getElementById("notification-bell-icon"),
        notifDropdown: document.getElementById("notif-dropdown"),
        notifBadge: document.getElementById("notif-badge"),
        profileAvatar: document.getElementById("profile-avatar"),
        profileDropdown: document.getElementById("profile-dropdown"),
        btnProfileAccount: document.getElementById("btn-profile-account"),
        btnProfileSettings: document.getElementById("btn-profile-settings"),
        modalContainer: document.getElementById("modal-container"),
        toastContainer: document.getElementById("toast-container"),
        chatbotToggle: document.getElementById("chatbot-toggle"),
        chatbotWindow: document.getElementById("chatbot-window"),
        chatbotClose: document.getElementById("chatbot-close"),
        chatInput: document.getElementById("chat-input-text"),
        chatSend: document.getElementById("chat-send"),
        chatMessages: document.getElementById("chat-messages"),
        metrics: {
            score: document.getElementById("metric-score"),
            critical: document.getElementById("metric-critical"),
            resolved: document.getElementById("metric-resolved"),
            ai: document.getElementById("metric-ai")
        }
    };
    
    let riskChartInstance = null;
    let deptChartInstance = null;

    // Initialization
    function init() {
        bindEvents();
        window.complianceEngine.subscribe(() => renderAll());
        
        // Setup initial dummy alert
        registerAlert("System Initialized", "Compliance monitor is fully operational.", "low");

        document.addEventListener("click", (e) => {
            if (!e.target.closest('.header-search')) elements.searchSuggestions.classList.remove('show');
            if (!e.target.closest('#notification-wrapper')) elements.notifDropdown.classList.remove('show');
            if (!e.target.closest('#profile-wrapper')) elements.profileDropdown.classList.remove('show');
        });
        
        // Wait for login rather than renderAll instantly
        // renderAll();
    }

    // Binding Events
    function bindEvents() {
        elements.btnLogin.addEventListener("click", () => {
            elements.loginOverlay.style.opacity = "0";
            setTimeout(() => {
                elements.loginOverlay.style.display = "none";
                elements.appContainer.classList.add("visible");
                window.appState.role = elements.loginRole.value;
                elements.roleSelect.value = elements.loginRole.value;
                
                // Set role text dynamically
                const roleText = elements.loginRole.options[elements.loginRole.selectedIndex].text;
                
                renderAll();
                window.app.showToast("Authentication Successful", `Signed in securely to ComplyAI`, "success");
            }, 400);
        });

        elements.navItems.forEach(item => {
            item.addEventListener("click", (e) => {
                e.preventDefault();
                const viewId = item.getAttribute("data-view");
                switchView(viewId);
                updateNavUI(viewId);
            });
        });

        elements.roleSelect.addEventListener("change", (e) => { window.appState.role = e.target.value; renderAll(); });
        elements.regionSelect.addEventListener("change", (e) => { window.appState.region = e.target.value; renderAll(); });

        // Search Bar Smart Suggestions
        elements.searchInput.addEventListener("input", (e) => {
            const q = e.target.value.toLowerCase().trim();
            window.appState.searchQuery = q;
            renderAll();

            if(q.length > 0) {
                elements.searchSuggestions.classList.add("show");
                elements.searchSuggestions.innerHTML = "";
                const filtered = window.appState.updates.filter(u => u.title.toLowerCase().includes(q) || (u.dept && u.dept.toLowerCase().includes(q)));
                if(filtered.length === 0) {
                    elements.searchSuggestions.innerHTML = `<div style="padding:15px; color:var(--text-secondary); text-align:center;">No direct update matches</div>`;
                } else {
                    filtered.slice(0,4).forEach(f => {
                        const div = document.createElement("a");
                        div.className = "dropdown-item";
                        div.innerHTML = `<strong style="font-size:0.85rem">${f.title}</strong><span style="font-size:0.75rem; color:var(--text-secondary)">Dept: ${f.dept}</span>`;
                        div.onclick = () => { elements.searchInput.value = f.title; window.appState.searchQuery = f.title.toLowerCase(); renderAll(); };
                        elements.searchSuggestions.appendChild(div);
                    });
                }
            } else {
                elements.searchSuggestions.classList.remove("show");
            }
        });

        elements.btnSimulate.addEventListener("click", () => {
            const update = window.complianceEngine.simulateKYCRuleChange();
            if(update) {
                elements.btnSimulate.classList.add("shake-animation");
                setTimeout(() => elements.btnSimulate.classList.remove("shake-animation"), 400);
                showToast("Critical Component Intercepted", update.title, "danger");
                registerAlert("Critical Alert Detected", update.title, "critical");
                renderAll(); // guarantee everything updates magically
            }
        });

        elements.chatbotToggle.addEventListener("click", () => elements.chatbotWindow.classList.remove("hidden"));
        elements.chatbotClose.addEventListener("click", () => elements.chatbotWindow.classList.add("hidden"));
        elements.chatSend.addEventListener("click", handleChat);
        elements.chatInput.addEventListener("keypress", (e) => { if(e.key === "Enter") handleChat(); });
        
        elements.notifBellIcon.addEventListener("click", () => {
            elements.notifDropdown.classList.toggle("show");
        });

        elements.profileAvatar.addEventListener("click", () => {
            elements.profileDropdown.classList.toggle("show");
        });

        elements.btnProfileAccount.addEventListener("click", (e) => {
            e.preventDefault();
            elements.profileDropdown.classList.remove("show");
            showAccountModal();
        });

        elements.btnProfileSettings.addEventListener("click", (e) => {
            e.preventDefault();
            elements.profileDropdown.classList.remove("show");
            showSettingsModal();
        });

        document.getElementById("card-score").addEventListener("click", () => { switchView("policies"); updateNavUI("policies"); });
        document.getElementById("card-critical").addEventListener("click", () => { switchView("regulations"); updateNavUI("regulations"); });
        document.getElementById("card-resolved").addEventListener("click", () => { showResolvedModal(); });
        document.getElementById("card-ai").addEventListener("click", () => elements.chatbotWindow.classList.remove("hidden"));
    }

    function updateNavUI(viewId) {
        elements.navItems.forEach(n => n.classList.remove("active"));
        const targetNav = document.querySelector(`.nav-item[data-view="${viewId}"]`);
        if(targetNav) targetNav.classList.add("active");
    }

    function switchView(viewId) {
        elements.views.forEach(v => v.classList.remove("active"));
        const targetView = document.getElementById("view-" + viewId);
        if(targetView) targetView.classList.add("active");
        
        const titles = {
            "dashboard": "Dashboard",
            "regulations": "Regulatory Compliance",
            "policies": "Company Policies",
            "audit": "Compliance Audit Log"
        };
        document.getElementById("page-title").textContent = titles[viewId] || "Dashboard";
    }

    // --- FILTERING ---
    function filterByRoleAndRegionAndSearch(items, checkDept = true) {
        return items.filter(item => {
            let rolePass = true;
            if(checkDept && window.appState.role !== "admin" && item.dept) {
                rolePass = item.dept.toLowerCase().includes(window.appState.role.toLowerCase()) || window.appState.role.toLowerCase() === "compliance";
            }
            
            let regionPass = true;
            if(window.appState.region !== "All") {
                if(item.region && item.region !== "Global" && item.region !== window.appState.region) regionPass = false;
            }

            let searchPass = true;
            if(window.appState.searchQuery) {
                const q = window.appState.searchQuery;
                searchPass = (item.title && item.title.toLowerCase().includes(q)) || 
                             (item.desc && item.desc.toLowerCase().includes(q)) ||
                             (item.event && item.event.toLowerCase().includes(q));
            }
            return rolePass && regionPass && searchPass;
        });
    }

    // --- RENDERING ---
function renderAll() {
        updateBadges();
        renderIntegrations();
        renderActionPanel();
        renderDashboardUpdates();
        renderRegulations();
        renderPolicies();
        renderAudit();
        renderCharts();
    }

    function updateBadges() {
        const filteredUpdates = filterByRoleAndRegionAndSearch(window.appState.updates, true);
        const criticalCount = filteredUpdates.filter(u => u.risk === 'critical').length;
        elements.metrics.critical.textContent = criticalCount;
        
        const trendCrit = document.getElementById("trend-critical");
        if (criticalCount > 0) {
            elements.metrics.critical.classList.add("critical-text");
            const topCrit = filteredUpdates.find(u => u.risk === 'critical');
            trendCrit.textContent = "Top issue: " + (topCrit ? topCrit.title : "Multiple risks");
            trendCrit.className = "trend trend-danger";
        } else {
            elements.metrics.critical.classList.remove("critical-text");
            trendCrit.textContent = "No critical risks detected. System stable.";
            trendCrit.className = "trend trend-neutral";
        }

        const completed = filteredUpdates.filter(u => u.workflow === 'Completed').length;
        const pending = filteredUpdates.length - completed;
        const trendScore = document.querySelector("#card-score .trend");
        
        if (criticalCount > 0) {
            elements.metrics.score.textContent = "85%"; 
            elements.metrics.score.classList.add("critical-text");
        } else {
            elements.metrics.score.textContent = "98%";
            elements.metrics.score.classList.remove("critical-text");
        }
        trendScore.textContent = `${pending} pending updates, ${completed} completed`;
        trendScore.className = pending > 0 ? "trend trend-warning" : "trend";

        const filteredAudit = filterByRoleAndRegionAndSearch(window.appState.auditLog, true);
        const resolvedList = filteredAudit.filter(a => a.status.toLowerCase() === 'resolved');
        elements.metrics.resolved.textContent = resolvedList.length;
        
        const trendResolved = document.querySelector("#card-resolved .trend");
        if(resolvedList.length > 0) {
            trendResolved.textContent = `${resolvedList[0].event} completed successfully`;
        } else {
            trendResolved.textContent = "No recent resolutions logged";
        }

        elements.metrics.ai.textContent = window.appState.aiInsights;
        
        const trendAI = document.querySelector("#card-ai .trend");
        if(window.appState.aiInsights > 0 && filteredUpdates.length > 0) {
            const deptCounts = {};
            filteredUpdates.forEach(u => { const d = u.dept || 'Other'; deptCounts[d] = (deptCounts[d] || 0) + 1; });
            const topDept = Object.keys(deptCounts).reduce((a, b) => deptCounts[a] > deptCounts[b] ? a : b);
            trendAI.textContent = `${topDept} operations are most impacted this week`;
        } else if (window.appState.aiInsights === 0) {
            trendAI.textContent = "Awaiting interactions to generate insights";
        }
    }

    function renderIntegrations() {
        const container = document.getElementById("integrations-container");
        container.innerHTML = "";
        Object.keys(window.appState.integrations).forEach(key => {
            const int = window.appState.integrations[key];
            let dotColor = "var(--success)";
            if(int.status === "Warning") dotColor = "var(--warning)";
            if(int.status === "Syncing") dotColor = "var(--accent-blue)";

            const affectedUpdates = window.appState.updates.filter(u => u.dept === int.id && u.workflow !== "Completed").length;

            const card = document.createElement("div");
            card.className = "integration-card tooltip-container";
            card.innerHTML = `
                <div class="int-icon"><i class="fa-solid ${int.icon}"></i></div>
                <div class="int-info">
                    <h5>${int.name}</h5>
                    <span><span class="int-dot" style="background:${dotColor}"></span>${affectedUpdates} update(s) pending, sync ${int.sync}</span>
                </div>
                <span class="tooltip-text" style="bottom:105%">Click for connection details</span>
            `;
            card.onclick = () => showIntegrationModal(int, affectedUpdates);
            container.appendChild(card);
        });
    }

    function renderDashboardUpdates() {
        const list = document.getElementById("dashboard-update-list");
        list.innerHTML = "";
        
        const filteredUpdates = filterByRoleAndRegionAndSearch(window.appState.updates, true);
        const updatesToRender = filteredUpdates.slice(0, 5); 
        
        updatesToRender.forEach(u => {
            const item = document.createElement("div");
            item.className = `update-item ${u.isNew ? 'critical-new' : ''}`;
            
            let icon = '<i class="fa-solid fa-circle-exclamation" style="color:var(--warning)"></i>';
            if(u.risk === 'critical') icon = '<i class="fa-solid fa-triangle-exclamation" style="color:var(--danger)"></i>';
            if(u.risk === 'low') icon = '<i class="fa-solid fa-circle-info" style="color:var(--accent-blue)"></i>';

            let deadlineHtml = '';
            if(u.deadline) {
                const relativeStr = window.utils.formatDateRelative(u.deadline);
                const isOverdue = new Date(u.deadline) < new Date();
                const progress = window.utils.calculateProgress(u.deadline);
                const badgeClass = isOverdue ? 'overdue' : (progress < 50 ? 'safe' : '');
                
                let pBg = 'var(--accent-blue)';
                if(isOverdue) pBg = 'var(--danger)'; 
                else if (progress > 80) pBg = 'var(--warning)';

                deadlineHtml = `
                    <div style="width:100%; margin-bottom:10px;">
                        <span class="deadline-badge ${badgeClass}"><i class="fa-regular ${isOverdue ? 'fa-calendar-xmark' : 'fa-calendar'}"></i> ${relativeStr}</span>
                        <div class="progress-container"><div class="progress-bar" style="width:${progress}%; background:${pBg};"></div></div>
                    </div>
                `;
            }

            let actionBtn = ``;
            if (u.risk === 'critical') {
                actionBtn = `<button class="btn btn-primary" style="font-size:0.8rem; padding: 4px 8px; width:100%; justify-content:center;" onclick="window.app.showImpactModal()">Analyze Impact</button>`;
            } else {
                u.workflow = u.workflow || "Pending";
                if(u.workflow === "Pending" && u.deadline) {
                    actionBtn = `<button class="btn btn-outline" style="font-size:0.8rem; padding: 4px 8px; width:100%; justify-content:center;" onclick="window.app.updateWorkflow(${u.id}, 'In Progress')">Start Review</button>`;
                } else if(u.workflow === "In Progress") {
                    actionBtn = `<button class="btn btn-warning" style="font-size:0.8rem; padding: 4px 8px; width:100%; justify-content:center;" onclick="window.app.updateWorkflow(${u.id}, 'Completed')">Mark Completed</button>`;
                } else if(u.workflow === "Completed") {
                    actionBtn = `<span style="font-size:0.8rem; color:var(--success)"><i class="fa-solid fa-check"></i> Dispatched</span>`;
                }
            }

            let workflowBadgeHtml = '';
            if(u.workflow) {
                let wColor = "var(--text-secondary)";
                if(u.workflow === "In Progress") wColor = "var(--accent-blue)";
                if(u.workflow === "Completed") wColor = "var(--success)";
                workflowBadgeHtml = `<span class="tag" style="border:1px solid ${wColor}; color:${wColor}; background:transparent;">${u.workflow}</span>`;
            }

            item.innerHTML = `
                <div class="update-content" style="flex:1; padding-right:15px;">
                    <div class="tags" style="margin-bottom:6px;">
                        <span class="tag ${u.risk}">${u.risk.toUpperCase()}</span>
                        <span class="tag dept">${u.dept}</span>
                        ${workflowBadgeHtml}
                    </div>
                    <h4 style="margin-bottom:8px;">${icon} ${u.title}</h4>
                    <p style="margin-bottom:0;">${u.desc}</p>
                </div>
                <div class="update-action" style="min-width:200px;">
                    <span class="time" style="margin-bottom:5px; align-self:flex-end;">Logged: ${u.time}</span>
                    ${deadlineHtml}
                    ${actionBtn}
                </div>
            `;
            list.appendChild(item);
        });
    }

    function renderRegulations() {
        const list = document.getElementById("regulations-list");
        list.innerHTML = "";
        const filtered = filterByRoleAndRegionAndSearch(window.appState.regulations, true);
        filtered.forEach(r => {
            const div = document.createElement("div"); div.className = "info-card";
            div.innerHTML = `<h4><i class="fa-solid fa-book"></i> ${r.title} ${r.region ? `<span class="tag" style="float:right">${r.region}</span>` : ''}</h4><p style="color:var(--text-secondary); margin-bottom:10px;">Authority: ${r.authority}</p><p ${r.updated ? 'style="color:var(--warning); font-weight:bold;"' : ''}>${r.desc}</p>`;
            list.appendChild(div);
        });
    }

    function renderPolicies() {
        const list = document.getElementById("policies-list");
        list.innerHTML = "";
        const filtered = filterByRoleAndRegionAndSearch(window.appState.policies, true);
        filtered.forEach(p => {
            const div = document.createElement("div"); div.className = "info-card"; div.id = `policy-${p.id}`;
            div.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:flex-start;"><div><h4><i class="fa-solid fa-file-contract"></i> ${p.title} ${p.region ? `<span class="tag" style="margin-left:10px">${p.region}</span>` : ''}</h4><p style="color:var(--text-secondary); margin-bottom:10px; font-size: 0.8rem;">Maps to: ${p.relatedReg}</p></div><button class="btn btn-outline" style="font-size:0.8rem; padding:4px 8px;" onclick="window.app.exportPDF('policy-${p.id}', '${p.title}')"><i class="fa-solid fa-file-pdf" style="color:var(--danger)"></i> Export PDF</button></div><div style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 6px;"><code ${p.updated ? 'style="color:var(--success);"' : ''}>${p.desc}</code></div>`;
            list.appendChild(div);
        });
    }

    function renderAudit() {
        const tbody = document.getElementById("audit-log-body"); tbody.innerHTML = "";
        const filtered = filterByRoleAndRegionAndSearch(window.appState.auditLog, true);
        filtered.forEach(a => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td style="font-size:0.85rem">${a.timestamp}</td><td><strong>${a.event}</strong></td><td>${a.dept}</td><td>${a.region || "Global"}</td><td>${a.action}</td><td><span class="status-badge status-${a.status.toLowerCase()}">${a.status}</span></td>`;
            tbody.appendChild(tr);
        });
    }

    function renderCharts() {
        const filteredUpdates = filterByRoleAndRegionAndSearch(window.appState.updates, true);
        
        // Risk Chart
        const riskCtx = document.getElementById('riskChart');
        if(riskCtx) {
            let critical = filteredUpdates.filter(u => u.risk === 'critical').length;
            let high = filteredUpdates.filter(u => u.risk === 'high').length;
            let medium = filteredUpdates.filter(u => u.risk === 'medium').length;

            if(riskChartInstance) {
                riskChartInstance.data.datasets[0].data = [critical, high, medium];
                riskChartInstance.update();
            } else {
                riskChartInstance = new Chart(riskCtx, {
                    type: 'doughnut',
                    data: {
                        labels: ['Critical', 'High Risk', 'Medium Risk'],
                        datasets: [{ data: [critical, high, medium], backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6'], borderWidth: 0, hoverOffset: 4 }]
                    },
                    options: { 
                        responsive: true, maintainAspectRatio: false, 
                        plugins: { legend: { position: 'right', labels: { color: '#e2e8f0'} } },
                        onClick: (e, elem) => {
                            if(elem.length > 0) { const idx = elem[0].index; const risks = ['critical', 'high', 'medium']; elements.searchInput.value = risks[idx]; window.appState.searchQuery = risks[idx]; renderAll(); }
                        }
                    }
                });
            }
        }

        // Dept Chart
        const deptCtx = document.getElementById('deptChart');
        if(deptCtx) {
            const deptCounts = {};
            filteredUpdates.forEach(u => { const d = u.dept || 'Other'; deptCounts[d] = (deptCounts[d] || 0) + 1; });
            const labels = Object.keys(deptCounts);
            
            if(deptChartInstance) {
                deptChartInstance.data.labels = labels;
                deptChartInstance.data.datasets[0].data = Object.values(deptCounts);
                deptChartInstance.update();
            } else {
                deptChartInstance = new Chart(deptCtx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [{ label: 'Updates', data: Object.values(deptCounts), backgroundColor: 'rgba(59, 130, 246, 0.8)', borderRadius: 4 }]
                    },
                    options: { 
                        responsive: true, maintainAspectRatio: false, 
                        plugins: { legend: { display: false } },
                        scales: { y: { ticks: { color: '#e2e8f0', stepSize: 1 }, grid: { color: '#334155' } }, x: { ticks: { color: '#e2e8f0' }, grid: { display: false } } },
                        onClick: (e, elem) => {
                            if(elem.length > 0) { const idx = elem[0].index; elements.searchInput.value = deptChartInstance.data.labels[idx]; window.appState.searchQuery = deptChartInstance.data.labels[idx].toLowerCase(); renderAll(); }
                        }
                    }
                });
            }
        }
    }

    // --- UTILS, MODALS & TOASTS ---
    window.app = { showImpactModal, showResolvedModal, exportPDF, markTaskCompleted, updateWorkflow, showToast };

    function updateWorkflow(id, newState) {
        const u = window.appState.updates.find(x => x.id === id);
        if(u) {
            u.workflow = newState;
            if(newState === 'Completed') {
                u.risk = "low";
                u.deadline = "";
                window.appState.auditLog.unshift({ timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toLocaleDateString(), event: "Workflow: " + u.title, dept: u.dept, region: u.region, action: "Task Completed", status: "Resolved" });
                showToast("Workflow Completed", `Task "${u.title}" officially resolved.`, "success");
            } else {
                showToast("Workflow Updated", `Task "${u.title}" is now ${newState}.`, "info");
            }
            renderAll();
        }
    }

    function renderActionPanel() {
        const container = document.getElementById("action-panel-container");
        if(!container) return;
        container.innerHTML = "";
        
        const filtered = filterByRoleAndRegionAndSearch(window.appState.updates, true);
        const actions = filtered.filter(u => u.risk === 'critical' || u.workflow === 'In Progress').slice(0, 2);
        
        if(actions.length === 0) {
            container.innerHTML = `<div style="padding:15px; color:var(--success); border:1px solid var(--success-bg); border-radius:6px; background:var(--success-bg)">No immediate actions required. Policies are aligned.</div>`;
            return;
        }

        actions.forEach(c => {
            const isCritical = c.risk === 'critical';
            container.innerHTML += `
                <div style="background:rgba(255,255,255,0.02); border:1px solid ${isCritical ? 'var(--danger-bg)' : 'var(--border-color)'}; padding:15px; border-radius:8px; display:flex; justify-content:space-between; align-items:center; transition:var(--transition);" onmouseover="this.style.backgroundColor='rgba(255,255,255,0.05)'" onmouseout="this.style.backgroundColor='rgba(255,255,255,0.02)'">
                    <div>
                        <strong style="color:var(--text-primary); display:block; margin-bottom:5px;"><i class="fa-solid fa-bolt" style="color:${isCritical ? 'var(--danger)' : 'var(--accent-blue)'}"></i> ${c.title}</strong>
                        <span style="font-size:0.8rem; color:var(--text-secondary)">AI Directs: ${isCritical ? 'Analyze impact vectors immediately' : 'Proceed with task completion framework'}</span>
                    </div>
                    <button class="btn btn-outline" style="font-size:0.8rem" onclick="window.app.${isCritical ? 'showImpactModal()' : `updateWorkflow(${c.id}, 'Completed')`}"><i class="fa-solid fa-arrow-right"></i> Respond</button>
                </div>
            `;
        });
    }

    function markTaskCompleted(id) {
        const u = window.appState.updates.find(x => x.id === id);
        if(u) {
            u.risk = "low";
            u.deadline = ""; // mark complete
            window.appState.auditLog.unshift({ timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toLocaleDateString(), event: "Action: " + u.title, dept: u.dept, region: u.region, action: "Manual Force Complete", status: "Resolved" });
            renderAll();
            showToast("Update Resolved", `Task "${u.title}" marked as completed.`, "success");
            registerAlert("Task Resolved", `User completed ${u.title}`, "low");
        }
    }

    function exportPDF(elementId, title) {
        const element = document.getElementById(elementId);
        const opt = { margin: 10, filename: `${title.replace(/\s+/g, '_')}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' } };
        const oldBg = element.style.backgroundColor; element.style.backgroundColor = "#fff"; element.style.color = "#000"; element.querySelector("button").style.display = "none";
        html2pdf().set(opt).from(element).save().then(() => {
            element.style.backgroundColor = oldBg; element.style.color = "var(--text-primary)"; element.querySelector("button").style.display = "block";
            showToast("Document Generated", `${title} PDF downloaded.`, "success");
        });
    }

    function showToast(title, message, type="info") {
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        let iconHtml = `<i class="fa-solid fa-bell"></i>`;
        if (type === "danger" || type === "critical") iconHtml = `<i class="fa-solid fa-triangle-exclamation"></i>`;
        if (type === "success") iconHtml = `<i class="fa-solid fa-check-circle"></i>`;

        toast.innerHTML = `<div class="toast-icon">${iconHtml}</div><div class="toast-body"><h4>${title}</h4><p>${message}</p></div>`;
        elements.toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 5500);
    }

    function registerAlert(title, desc, risk) {
        window.appState.alertHistory.unshift({title, desc, time: "Just now", risk});
        window.appState.notifications++;
        
        elements.notifBadge.textContent = window.appState.notifications;
        elements.notifBadge.classList.remove("hidden");

        const list = document.getElementById("notif-list");
        list.innerHTML = "";
        window.appState.alertHistory.slice(0,5).forEach(a => {
            let color = "var(--accent-blue)";
            if(a.risk==="critical" || a.risk==="high") color = "var(--danger)";
            list.innerHTML += `<div class="dropdown-item"><strong style="color:${color}; font-size:0.85rem;">${a.title}</strong><span style="font-size:0.75rem">${a.desc}</span></div>`;
        });
    }

    function showIntegrationModal(int, affectedUpdates) {
        const overlay = document.createElement("div"); overlay.className = "modal-overlay";
        let statusColor = "var(--success)"; if(int.status==="Warning") statusColor="var(--warning)"; if(int.status==="Syncing") statusColor="var(--accent-blue)";
        
        overlay.innerHTML = `
            <div class="modal-content" style="max-width:500px;">
                <div class="modal-header">
                    <h3 style="display:flex; align-items:center; gap:10px;"><i class="fa-solid ${int.icon}"></i> Integration: ${int.name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="modal-body">
                    <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-color); padding:15px; border-radius:8px;">
                        <h4 style="margin-bottom:15px; font-weight:600;">System Connection Health</h4>
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span style="color:var(--text-secondary)">Link Status</span> <strong style="color:${statusColor}">${int.status}</strong></div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span style="color:var(--text-secondary)">Pending Dept Updates</span> <strong>${affectedUpdates} update(s) detected</strong></div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span style="color:var(--text-secondary)">Last Auto-Sync</span> <strong>${int.sync}</strong></div>
                        <div style="display:flex; justify-content:space-between;"><span style="color:var(--text-secondary)">Error Rate</span> <strong>${int.status === "Warning" ? "2.4% (Elevated)" : "0.01%"}</strong></div>
                    </div>
                </div>
                <div class="modal-footer"><button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Close</button></div>
            </div>`;
        elements.modalContainer.appendChild(overlay);
    }
    
    function showAccountModal() {
        const overlay = document.createElement("div"); overlay.className = "modal-overlay";
        overlay.innerHTML = `
            <div class="modal-content" style="max-width:500px;">
                <div class="modal-header">
                    <h3 style="display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-user"></i> My Account Profile</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="modal-body">
                    <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px;">
                        <img src="https://ui-avatars.com/api/?name=Admin+User&background=0f111a&color=3b82f6" alt="Avatar" style="width:80px; height:80px; border-radius:50%; border:3px solid var(--accent-blue)">
                        <div>
                            <h3 style="margin-bottom:5px;">Admin User</h3>
                            <p style="color:var(--text-secondary); margin-bottom:5px;"><i class="fa-regular fa-envelope"></i> admin@complyai.com</p>
                            <span class="tag dept">Global Administrator</span>
                        </div>
                    </div>
                    
                    <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-color); padding:15px; border-radius:8px;">
                        <h4 style="margin-bottom:15px; font-weight:600; border-bottom:1px solid var(--border-color); padding-bottom:10px;">Engagement Metrics</h4>
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span style="color:var(--text-secondary)">Total Sessions</span> <strong>428</strong></div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span style="color:var(--text-secondary)">Policies Reviewed</span> <strong>47</strong></div>
                        <div style="display:flex; justify-content:space-between;"><span style="color:var(--text-secondary)">Last Login</span> <strong>Today, 08:30 AM</strong></div>
                    </div>
                </div>
                <div class="modal-footer"><button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Dismiss</button><button class="btn btn-primary" onclick="window.app.showToast('Profile Updated', 'Your details have been successfully saved.', 'success'); this.closest('.modal-overlay').remove()">Save Changes</button></div>
            </div>`;
        elements.modalContainer.appendChild(overlay);
    }

    function showSettingsModal() {
        const overlay = document.createElement("div"); overlay.className = "modal-overlay";
        overlay.innerHTML = `
            <div class="modal-content" style="max-width:500px;">
                <div class="modal-header">
                    <h3 style="display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-gear"></i> System Settings</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom:20px;">
                        <label style="display:block; margin-bottom:8px; color:var(--text-secondary); font-weight:600;">Notification Preferences</label>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:10px;">
                            <span>Email Policy Alerts</span>
                            <div style="position:relative"><input type="checkbox" checked style="accent-color:var(--accent-blue); width:18px; height:18px; cursor:pointer;"></div>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px; border:1px solid var(--border-color); border-radius:6px;">
                            <span>SMS Alerts (Risk >= High)</span>
                            <div style="position:relative"><input type="checkbox" style="accent-color:var(--accent-blue); width:18px; height:18px; cursor:pointer;"></div>
                        </div>
                    </div>

                    <div>
                        <label style="display:block; margin-bottom:8px; color:var(--text-secondary); font-weight:600;">AI Engine Threshold Mode</label>
                        <select style="width:100%; padding:10px; background:var(--bg-secondary); border:1px solid var(--border-color); color:var(--text-primary); border-radius:6px; outline:none; cursor:pointer;">
                            <option>Strict Compliance (Default)</option>
                            <option>Experimental / Advisory Parsing</option>
                            <option>Automated Enforcement Protocol</option>
                        </select>
                        <p style="margin-top:8px; font-size:0.75rem; color:var(--text-secondary);">Controls how aggressive the AI responds to parsing complex regulatory bodies.</p>
                    </div>
                </div>
                <div class="modal-footer"><button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" onclick="window.app.showToast('Settings Saved', 'Your system preferences have been securely updated.', 'success'); this.closest('.modal-overlay').remove()">Save Preferences</button></div>
            </div>`;
        elements.modalContainer.appendChild(overlay);
    }

    function showResolvedModal() {
        const resolvedItems = window.appState.auditLog.filter(a => a.status.toLowerCase() === "resolved");
        const count = resolvedItems.length;
        const overlay = document.createElement("div"); overlay.className = "modal-overlay";
        let listHTML = `<ul style="list-style-type: none; padding: 0;">`;
        resolvedItems.forEach(item => { listHTML += `<li style="padding: 15px; border-bottom: 1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;"><div><strong style="color:var(--text-primary); font-size:1rem;">${item.event}</strong> <br><span style="font-size:0.8rem; color:var(--text-secondary)"><i class="fa-regular fa-clock"></i> ${item.timestamp}</span></div><span class="status-badge status-resolved">${item.status}</span></li>`; });
        listHTML += `</ul>`;

        overlay.innerHTML = `<div class="modal-content" style="max-width: 600px;"><div class="modal-header"><h3 style="color:var(--success); display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-check-to-slot"></i> Resolved Actions (${count} items)</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fa-solid fa-xmark"></i></button></div><div class="modal-body" style="padding:0;">${listHTML}</div><div class="modal-footer"><button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Close</button></div></div>`;
        elements.modalContainer.appendChild(overlay);
    }

    function showImpactModal() {
        window.appState.aiInsights++; updateBadges();
        const impact = window.complianceEngine.generateImpactAnalysis();
        const overlay = document.createElement("div"); overlay.className = "modal-overlay";
        overlay.innerHTML = `<div class="modal-content"><div class="modal-header"><h3 style="color:var(--danger); display:flex; align-items:center; gap:10px;"><i class="fa-solid fa-triangle-exclamation"></i> ${impact.title}</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fa-solid fa-xmark"></i></button></div><div class="modal-body"><div style="display:flex; justify-content:space-between; margin-bottom: 20px;"><span class="tag critical">${impact.riskLevel}</span><span class="tag dept">Depts: ${impact.departments.join(", ")}</span></div><div class="ai-reasoning"><strong><i class="fa-solid fa-wand-magic-sparkles"></i> AI Reasoning:</strong><p style="margin-top:5px">${impact.aiReasoning}</p></div><h4 style="margin: 20px 0 10px;">Affected Policy: ${impact.affectedPolicy}</h4><div style="display:flex; gap:15px; margin-bottom: 10px;"><div style="flex:1; background:rgba(239, 68, 68, 0.1); padding: 15px; border-radius:8px; border:1px solid rgba(239, 68, 68, 0.3)"><strong style="color:var(--danger)">Current Text:</strong><p style="margin-top:5px; font-size:0.9rem">${impact.currentText}</p></div><div style="flex:1; background:rgba(16, 185, 129, 0.1); padding: 15px; border-radius:8px; border:1px solid rgba(16, 185, 129, 0.3)"><strong style="color:var(--success)">AI Suggested Action:</strong><p style="margin-top:5px; font-size:0.9rem">${impact.suggestedText}</p></div></div></div><div class="modal-footer"><button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Dismiss</button><button class="btn btn-primary" id="btn-apply-policy"><i class="fa-solid fa-check"></i> Apply Policy Change</button></div></div>`;
        elements.modalContainer.appendChild(overlay);
        
        document.getElementById("btn-apply-policy").addEventListener("click", () => {
            window.complianceEngine.applyPolicyUpdate(); overlay.remove(); if(window.appState.notifications>0) window.appState.notifications--;
            showToast("Policy Updated", "KYC period recorded in audit logs and policies updated via AI directive.", "success");
        });
    }

    // --- CHATBOT ---
    function handleChat() {
        const text = elements.chatInput.value.trim();
        if(!text) return;
        const userMsg = document.createElement("div"); userMsg.className = "message user"; userMsg.textContent = text;
        elements.chatMessages.appendChild(userMsg); elements.chatInput.value = ""; elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;

        setTimeout(() => {
            const aiMsg = document.createElement("div"); aiMsg.className = "message ai";
            let response = "I'm your AI compliance assistant. Try checking some of the quick prompts above!";
            const lowerText = text.toLowerCase();
            
            if(lowerText.includes("high-risk") || lowerText.includes("critical") || lowerText.includes("latest")) {
                const critical = window.appState.updates.filter(u => u.risk === "critical" || u.risk === "high");
                response = critical.length > 0 ? `I found ${critical.length} critical/high risk updates. The latest is: "${critical[0].title}" affecting ${critical[0].dept}.` : "There are currently no high-risk or critical updates! You are fully compliant.";
            } else if (lowerText.includes("department") && lowerText.includes("affected")) {
                const deptCounts = {}; window.appState.updates.forEach(u => { const d = u.dept || 'Other'; deptCounts[d] = (deptCounts[d] || 0) + 1; });
                const maxDept = Object.keys(deptCounts).reduce((a, b) => deptCounts[a] > deptCounts[b] ? a : b);
                response = `The most affected department is currently ${maxDept} with ${deptCounts[maxDept]} ongoing updates that require review.`;
            } else if(lowerText.includes("kyc") || lowerText.includes("onboarding")) {
                let currentKyc = window.appState.regulations.find(r => r.id === 'reg-kyc').desc;
                response = "The current KYC regulation context: " + currentKyc;
            } 
            aiMsg.textContent = response; elements.chatMessages.appendChild(aiMsg); elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
            window.appState.aiInsights++; updateBadges();
        }, 600);
    }
    init();
});
