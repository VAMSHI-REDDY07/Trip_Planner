document.addEventListener('DOMContentLoaded', () => {
    const plannerForm = document.getElementById('plannerForm');
    const generateBtn = document.getElementById('generateBtn');
    const statusEl = document.getElementById('status');
    const itineraryContainer = document.getElementById('itineraryContainer');
    const resultsEmpty = document.getElementById('resultsEmpty');
    const userInfo = document.getElementById('userInfo');
    let loadingInterval = null;
    let lastPayload = null;

    if (!plannerForm || !itineraryContainer) return;

    initializeView();
    ensureAuthenticated();
    renderUserBadge();

    plannerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const form = new FormData(plannerForm);
        const payload = {
            source: String(form.get('source') || '').trim(),
            destination: String(form.get('destination') || '').trim(),
            start_date: String(form.get('startDate') || '').trim(),
            end_date: String(form.get('endDate') || '').trim(),
            travelers: Number(form.get('travelers') || 1),
            budget: form.get('budget') ? Number(form.get('budget')) : undefined,
            interests: form.get('interests')
                ? String(form.get('interests')).split(',').map((s) => s.trim()).filter(Boolean)
                : []
        };

        const validationError = validatePayload(payload);
        if (validationError) {
            renderError(validationError);
            return;
        }

        lastPayload = JSON.parse(JSON.stringify(payload));
        await requestItinerary(payload, { shouldSaveTrip: true });
    });

    async function requestItinerary(payload, { shouldSaveTrip } = { shouldSaveTrip: true }) {
        if (generateBtn) generateBtn.disabled = true;
        startLoadingTimeline();

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5 * 60 * 1000);

            const response = await fetch('/api/v1/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            clearTimeout(timeout);

            if (!response.ok) {
                throw new Error(`Server error (${response.status})`);
            }

            const data = await response.json();
            if (shouldSaveTrip) {
                saveTrip(payload, data);
            }
            renderItinerary(data);
        } catch (error) {
            console.error('Backend error:', error);
            renderError(error.message || 'Failed to generate itinerary.');
        } finally {
            if (generateBtn) generateBtn.disabled = false;
            hideLoading();
        }
    }

    function initializeView() {
        if (resultsEmpty) resultsEmpty.style.display = 'block';
        itineraryContainer.style.display = 'none';
        itineraryContainer.innerHTML = '';
    }

    function ensureAuthenticated() {
        try {
            const authRaw = localStorage.getItem('av_auth');
            const auth = authRaw ? JSON.parse(authRaw) : null;
            if (!auth || !auth.user) {
                window.location.href = 'login.html';
            }
        } catch (_) {
            window.location.href = 'login.html';
        }
    }

    function renderUserBadge() {
        if (!userInfo) return;

        try {
            const authRaw = localStorage.getItem('av_auth');
            if (!authRaw) return;

            const auth = JSON.parse(authRaw);
            const name = (auth.user && (auth.user.name || auth.user.email)) || auth.email || '';
            if (!name) return;

            const initials = String(name)
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join('') || 'U';

            const badge = document.createElement('div');
            badge.className = 'user-badge';
            badge.setAttribute('role', 'button');
            badge.setAttribute('aria-haspopup', 'true');
            badge.setAttribute('aria-expanded', 'false');

            const avatar = document.createElement('span');
            avatar.className = 'user-avatar';
            avatar.textContent = initials;

            const content = document.createElement('div');
            content.className = 'user-content';

            const title = document.createElement('span');
            title.className = 'user-name';
            title.textContent = name;

            const subtitle = document.createElement('span');
            subtitle.className = 'user-role';
            subtitle.textContent = 'Traveler';

            const menu = document.createElement('div');
            menu.className = 'user-menu';
            menu.innerHTML = `
                <button type="button" class="user-menu-item" data-action="dashboard">Dashboard</button>
                <button type="button" class="user-menu-item" data-action="home">Home</button>
                <button type="button" class="user-menu-item" data-action="plan">Plan New Trip</button>
                <button type="button" class="user-menu-item danger" data-action="logout">Log out</button>
            `;

            content.appendChild(title);
            content.appendChild(subtitle);
            badge.appendChild(avatar);
            badge.appendChild(content);
            badge.appendChild(menu);
            userInfo.appendChild(badge);

            badge.addEventListener('click', (event) => {
                event.stopPropagation();
                const open = menu.classList.toggle('open');
                badge.setAttribute('aria-expanded', open ? 'true' : 'false');
            });

            menu.addEventListener('click', (event) => {
                const item = event.target.closest('.user-menu-item');
                if (!item) return;
                const action = item.getAttribute('data-action');
                menu.classList.remove('open');
                badge.setAttribute('aria-expanded', 'false');

                if (action === 'dashboard') window.location.href = 'dashboard.html';
                if (action === 'home') window.location.href = 'index.html';
                if (action === 'plan') window.location.href = 'planner.html';
                if (action === 'logout') logoutUser();
            });

            document.addEventListener('click', () => {
                menu.classList.remove('open');
                badge.setAttribute('aria-expanded', 'false');
            });

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    menu.classList.remove('open');
                    badge.setAttribute('aria-expanded', 'false');
                }
            });
        } catch (_) {
            // Ignore malformed localStorage auth data.
        }
    }

    function logoutUser() {
        localStorage.removeItem('av_auth');
        localStorage.removeItem('av_user');
        localStorage.removeItem('av_authenticated');
        window.location.href = 'login.html';
    }

    function validatePayload(payload) {
        if (!payload.source || !payload.destination || !payload.start_date || !payload.end_date) {
            return 'Please fill all required fields.';
        }

        const start = new Date(payload.start_date);
        const end = new Date(payload.end_date);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return 'Please enter valid travel dates.';
        }

        if (end < start) {
            return 'Return date (End Date) cannot be earlier than departure date (Start Date).';
        }

        if (!Number.isInteger(payload.travelers) || payload.travelers < 1) {
            return 'Number of people must be at least 1.';
        }

        return null;
    }

    function renderItinerary(data) {
        if (resultsEmpty) resultsEmpty.style.display = 'none';

        itineraryContainer.style.display = 'block';
        itineraryContainer.innerHTML = '';

        if (data.final_report_text || data.report_file_content) {
            const header = createHeader('AI Travel Report', data);
            itineraryContainer.appendChild(header);

            const content = data.report_file_content || data.final_report_text;
            const reportDiv = document.createElement('div');
            reportDiv.className = 'ai-report-block';
            reportDiv.innerHTML = formatStructuredReport(content);

            itineraryContainer.appendChild(reportDiv);
            appendVideoLinks(data.youtube_videos || []);
            itineraryContainer.appendChild(createResultActions(content, data.final_report_file || 'travel_report.txt'));
            return;
        }

        if (Array.isArray(data.days) && data.days.length > 0) {
            const header = createHeader(data.summary || 'Your Itinerary', data);
            itineraryContainer.appendChild(header);

            const daysContainer = document.createElement('div');
            daysContainer.className = 'itinerary-days';

            data.days.forEach((day, index) => {
                const dayEl = document.createElement('div');
                dayEl.className = 'itinerary-day';

                const dayHeader = document.createElement('div');
                dayHeader.className = 'day-header';

                const dateEl = document.createElement('span');
                dateEl.className = 'day-date';
                dateEl.textContent = `Day ${index + 1} - ${day.date || 'TBD'}`;

                const summaryEl = document.createElement('span');
                summaryEl.className = 'day-summary';
                summaryEl.textContent = day.day_summary || '';

                dayHeader.appendChild(dateEl);
                dayHeader.appendChild(summaryEl);
                dayEl.appendChild(dayHeader);

                const list = document.createElement('ul');
                list.className = 'day-activities';

                (day.activities || []).forEach((activity) => {
                    const item = document.createElement('li');

                    if (activity.time) {
                        const timeEl = document.createElement('span');
                        timeEl.className = 'activity-time';
                        timeEl.textContent = activity.time;
                        item.appendChild(timeEl);
                    }

                    const titleEl = document.createElement('span');
                    titleEl.className = 'activity-title';
                    titleEl.textContent = activity.title || activity.description || '';
                    item.appendChild(titleEl);

                    list.appendChild(item);
                });

                dayEl.appendChild(list);
                daysContainer.appendChild(dayEl);
            });

            itineraryContainer.appendChild(daysContainer);
            appendVideoLinks(data.youtube_videos || []);
            itineraryContainer.appendChild(createResultActions(JSON.stringify(data, null, 2), 'itinerary.json'));
            return;
        }

        renderError('No itinerary content was returned by the server.');
    }

    function createHeader(titleText, data) {
        const header = document.createElement('div');
        header.className = 'itinerary-header';

        const title = document.createElement('h2');
        title.className = 'itinerary-title';
        title.textContent = titleText;

        const meta = document.createElement('div');
        meta.className = 'itinerary-meta';

        const generatedAt = document.createElement('span');
        generatedAt.textContent = `Generated: ${new Date().toLocaleString()}`;
        meta.appendChild(generatedAt);

        if (data.metadata && data.metadata.destination) {
            const destination = document.createElement('span');
            destination.textContent = `Destination: ${data.metadata.destination}`;
            meta.appendChild(destination);
        }

        if (Array.isArray(data.days)) {
            const days = document.createElement('span');
            days.textContent = `Duration: ${data.days.length} days`;
            meta.appendChild(days);
        }

        if (data.final_report_file) {
            const reportFile = document.createElement('span');
            reportFile.textContent = `Report: ${data.final_report_file}`;
            meta.appendChild(reportFile);
        }

        header.appendChild(title);
        header.appendChild(meta);
        return header;
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatStructuredReport(text) {
        if (!text) return '';

        const escaped = escapeHtml(text);
        const lines = escaped.split(/\r?\n/);
        const output = [];
        let inList = false;

        const closeList = () => {
            if (inList) {
                output.push('</ul>');
                inList = false;
            }
        };

        for (const rawLine of lines) {
            const line = rawLine.trim();

            if (!line) {
                closeList();
                continue;
            }

            if (/^###\s+/.test(line)) {
                closeList();
                output.push(`<h3>${line.replace(/^###\s+/, '')}</h3>`);
                continue;
            }

            if (/^##\s+/.test(line)) {
                closeList();
                output.push(`<h2>${line.replace(/^##\s+/, '')}</h2>`);
                continue;
            }

            if (/^#\s+/.test(line)) {
                closeList();
                output.push(`<h1>${line.replace(/^#\s+/, '')}</h1>`);
                continue;
            }

            if (/^[-*]\s+/.test(line)) {
                if (!inList) {
                    output.push('<ul>');
                    inList = true;
                }
                output.push(`<li>${line.replace(/^[-*]\s+/, '')}</li>`);
                continue;
            }

            closeList();
            output.push(`<p>${line}</p>`);
        }

        closeList();
        return output.join('');
    }

    function createResultActions(content, filename) {
        const actions = document.createElement('div');
        actions.className = 'actions-section';

        const button = document.createElement('button');
        button.className = 'action-btn primary';
        button.type = 'button';
        button.textContent = 'Download';

        button.addEventListener('click', () => {
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.click();
            URL.revokeObjectURL(url);
        });

        actions.appendChild(button);

        if (lastPayload) {
            const regenerateBtn = document.createElement('button');
            regenerateBtn.className = 'action-btn';
            regenerateBtn.type = 'button';
            regenerateBtn.textContent = 'Regenerate';
            regenerateBtn.addEventListener('click', async () => {
                await requestItinerary(lastPayload, { shouldSaveTrip: false });
            });
            actions.appendChild(regenerateBtn);
        }

        return actions;
    }

    function appendVideoLinks(videos) {
        if (!Array.isArray(videos) || videos.length === 0) return;

        const section = document.createElement('div');
        section.className = 'videos-section';

        const title = document.createElement('h3');
        title.textContent = 'Recommended Videos';
        section.appendChild(title);

        const list = document.createElement('div');
        list.className = 'video-links';

        videos.forEach((video, index) => {
            if (!video || !video.url) return;

            const link = document.createElement('a');
            link.href = video.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            const label = video.title || `Video ${index + 1}`;
            const channel = video.channel ? ` (${video.channel})` : '';
            link.textContent = `${index + 1}. ${label}${channel}`;
            list.appendChild(link);
        });

        if (list.childElementCount === 0) return;

        section.appendChild(list);
        itineraryContainer.appendChild(section);
    }

    function renderError(message) {
        if (resultsEmpty) resultsEmpty.style.display = 'none';

        itineraryContainer.style.display = 'block';
        itineraryContainer.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'itinerary-header';

        const title = document.createElement('h2');
        title.className = 'itinerary-title';
        title.textContent = 'Error';
        header.appendChild(title);

        const block = document.createElement('div');
        block.className = 'ai-report-block';
        block.textContent = message || 'Something went wrong.';

        itineraryContainer.appendChild(header);
        itineraryContainer.appendChild(block);
    }

    function startLoadingTimeline() {
        if (!statusEl) return;

        if (loadingInterval) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }

        const stages = [
            'Collecting trip details',
            'Fetching weather insights',
            'Finding places, food, and hotels',
            'Checking safety and travel updates',
            'Building final AI itinerary'
        ];
        let currentStage = 0;
        const startedAt = Date.now();
        const expectedTotalMs = 180000; // 3 minutes visual pacing
        const thresholds = [0, 0.18, 0.36, 0.58, 0.74];
        let finalDots = 1;

        const render = () => {
            const stageMarkup = stages
                .map((stage, index) => {
                    const label = (index === 4 && index === currentStage)
                        ? `${stage}${'.'.repeat(finalDots)}`
                        : stage;
                    const stateClass = index < currentStage
                        ? 'done'
                        : (index === currentStage ? 'active' : '');
                    return `<li class="${stateClass}">${escapeHtml(label)}</li>`;
                })
                .join('');

            const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
            const waitHint = currentStage >= 4
                ? 'Final step can take a little longer. Please wait...'
                : 'Preparing your plan...';

            statusEl.style.display = 'flex';
            statusEl.innerHTML = `
                <span class="spinner"></span>
                <div class="loading-progress">
                    <div class="loading-title">Generating your trip plan...</div>
                    <ul class="loading-stages">${stageMarkup}</ul>
                    <div class="loading-meta">${escapeHtml(waitHint)} (${elapsedSec}s)</div>
                </div>
            `;
        };

        render();
        loadingInterval = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            const ratio = Math.min(1, elapsed / expectedTotalMs);
            let nextStage = currentStage;
            for (let i = thresholds.length - 1; i >= 0; i -= 1) {
                if (ratio >= thresholds[i]) {
                    nextStage = i;
                    break;
                }
            }
            if (nextStage > currentStage) {
                currentStage = nextStage;
            }
            if (currentStage === 4) {
                finalDots = (finalDots % 3) + 1;
            }
            render();
        }, 1000);
    }

    function showLoading(text) {
        if (!statusEl) return;
        statusEl.style.display = 'flex';
        statusEl.innerHTML = `<span class="spinner"></span>${escapeHtml(text)}`;
    }

    function hideLoading() {
        if (!statusEl) return;
        if (loadingInterval) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }
        statusEl.style.display = 'none';
        statusEl.innerHTML = '';
    }

    function saveTrip(payload, data) {
        try {
            const raw = localStorage.getItem('savedTrips');
            const trips = raw ? JSON.parse(raw) : [];

            trips.unshift({
                destination: payload.destination,
                source: payload.source,
                start_date: payload.start_date,
                end_date: payload.end_date,
                travelers: payload.travelers,
                summary: data.summary || null,
                saved_at: new Date().toISOString()
            });

            localStorage.setItem('savedTrips', JSON.stringify(trips.slice(0, 20)));
        } catch (_) {
            // Ignore localStorage failures.
        }
    }
});
