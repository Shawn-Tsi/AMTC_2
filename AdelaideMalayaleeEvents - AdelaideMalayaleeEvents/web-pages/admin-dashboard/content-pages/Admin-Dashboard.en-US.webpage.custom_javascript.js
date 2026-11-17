// =====================================================================
// Admin Dashboard - Events
//
// Tabs:
//   Awaiting approval = Active and not yet approved (e.g. sent from Contact Us)
//   Live              = Active and approved (shown on Event Highlights)
//   Inactive          = Deactivated or rejected (hidden from the public)
//
// Needs the Yes/No column cr301_approved (default No) on Events List, and
// statuscode + cr301_approved in the Webapi/cr301_eventslist/fields setting.
//
// Dates: the rest of the site stores the time the user typed as if it were
// UTC (Contact Us adds ':00Z'), so we show and save it the same way.
// =====================================================================

const EVENTS_API = '/_api/cr301_eventslists';
const EVENT_FIELDS = [
    'cr301_eventname',
    'cr301_eventdate',
    'cr301_eventdescription',
    'cr301_category',
    'cr301_eventticketcost',
    'cr301_venuelocation',
    'cr301_eventlink',
    'statecode',
    'statuscode',
    'cr301_approved'
];

// statecode / statuscode pairs for a custom table
const ACTIVE = { statecode: 0, statuscode: 1 };
const INACTIVE = { statecode: 1, statuscode: 2 };

let allEvents = [];
let currentTab = 'pending';
let editingId = null;


// ---------------- Web API helper ----------------
// Adds the anti-forgery token Power Pages requires, and never hangs:
// every call either resolves or rejects (15 second timeout).
function apiRequest(options) {
    return new Promise(function (resolve, reject) {
        shell.getTokenDeferred()
            .done(function (token) {
                $.ajax($.extend(true, {
                    contentType: 'application/json',
                    timeout: 15000,
                    headers: {
                        '__RequestVerificationToken': token,
                        'OData-Version': '4.0',
                        'OData-MaxVersion': '4.0',
                        'Accept': 'application/json'
                    }
                }, options))
                    .done(function (data) { resolve(data); })
                    .fail(function (xhr) { reject(xhr); });
            })
            .fail(function () {
                reject(new Error('Could not get a security token. Please refresh the page.'));
            });
    });
}

// Turn a failed request into a readable message
function errorMessage(err) {
    if (err instanceof Error) return err.message;
    if (err && err.responseJSON && err.responseJSON.error) return err.responseJSON.error.message;
    if (err && err.status === 403) return 'You do not have permission to do this.';
    if (err && err.statusText === 'timeout') return 'The server took too long to answer. Please try again.';
    return 'Something went wrong (' + (err && err.status) + ').';
}


// ---------------- Load ----------------
async function loadEvents() {
    setStatus('Loading events...');

    let url = EVENTS_API + '?$select=' + EVENT_FIELDS.join(',') + '&$orderby=cr301_eventdate asc';
    const events = [];

    try {
        // Follow paging links in case there are more events than one page holds
        while (url) {
            const data = await apiRequest({ type: 'GET', url: url });
            events.push.apply(events, data.value || []);
            url = data['@odata.nextLink'] || null;
        }
    } catch (err) {
        console.error('Load failed:', err);
        setStatus('Could not load events: ' + errorMessage(err), true);
        return;
    }

    allEvents = events;
    render();
}


// ---------------- Which tab an event belongs to ----------------
function tabOf(event) {
    if (event.statecode === 1) return 'inactive';
    return event.cr301_approved === true ? 'live' : 'pending';
}


// ---------------- Render ----------------
function render() {
    const search = document.getElementById('admin-search').value.trim().toLowerCase();
    const counts = { pending: 0, live: 0, inactive: 0 };

    allEvents.forEach(function (event) { counts[tabOf(event)]++; });
    Object.keys(counts).forEach(function (tab) {
        document.getElementById('count-' + tab).textContent = counts[tab];
    });

    const shown = allEvents.filter(function (event) {
        if (tabOf(event) !== currentTab) return false;
        const name = (event.cr301_eventname || '').toLowerCase();
        return !search || name.indexOf(search) !== -1;
    });

    const list = document.getElementById('admin-event-list');
    list.innerHTML = '';
    // Studio's design view can bake "display: none" into the list's inline style
    // (it copies the CSS .event-list:empty rule). Clear it so the cards can show;
    // the stylesheet still hides the list while it is empty.
    list.style.removeProperty('display');

    if (shown.length === 0) {
        setStatus(search ? 'No events match your search.' : emptyMessage(currentTab));
        return;
    }
    setStatus('');

    shown.forEach(function (event) {
        list.appendChild(event.cr301_eventslistid === editingId ? buildEditCard(event) : buildViewCard(event));
    });
}

function emptyMessage(tab) {
    if (tab === 'pending') return 'No events are waiting for approval.';
    if (tab === 'live') return 'No live events.';
    return 'No inactive events.';
}

function setStatus(text, isError) {
    const status = document.getElementById('admin-status');
    status.textContent = text;
    status.classList.toggle('is-error', !!isError);
}


// ---------------- Small DOM helpers (textContent keeps user text safe) ----------------
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

function button(label, className, onClick) {
    const btn = el('button', 'admin-btn ' + className, label);
    btn.type = 'button';
    btn.addEventListener('click', onClick);
    return btn;
}

function detail(label, value) {
    const row = el('div', 'event-detail');
    row.appendChild(el('span', 'event-detail-label', label + ': '));
    row.appendChild(el('span', null, value));
    return row;
}

function formatDate(iso) {
    if (!iso) return 'No date';
    return new Date(iso).toLocaleString('en-AU', {
        timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short'
    });
}

// Ticketing sites events may link to. A link to any other site is never shown publicly.
// KEEP THIS LIST THE SAME in Contact Us and Event Highlights.
// Subdomains count too: "www.eventbrite.com.au" matches "eventbrite.com.au".
const TICKET_SITES = [
    'eventbrite.com', 'eventbrite.com.au',
    'trybooking.com',
    'humanitix.com',
    'ticketek.com.au',
    'ticketmaster.com.au',
    'moshtix.com.au',
    'oztix.com.au',
    'eventfinda.com.au'
];

// Returns the safe, normalised ticket link, or null if it is not allowed.
function safeTicketUrl(url) {
    if (typeof url !== 'string') return null;
    url = url.trim();
    // plain ASCII only, no spaces or backslashes: blocks hidden characters, look-alike letters and parser tricks
    if (!url || url.length > 500 || !/^[\x21-\x5b\x5d-\x7e]+$/.test(url)) return null;
    let parsed;
    try { parsed = new URL(url); } catch (e) { return null; }
    if (parsed.protocol !== 'https:') return null;              // no http:, javascript:, data: ...
    if (parsed.username || parsed.password) return null;        // no "https://eventbrite.com@evil.com" tricks
    if (parsed.port) return null;                               // no unusual ports
    const host = parsed.hostname.toLowerCase();
    const allowed = TICKET_SITES.some(function (site) {
        return host === site || host.endsWith('.' + site);
    });
    return allowed ? parsed.href : null;
}

// "Ticket link: <link>" so admins can check it before approving.
// A link that fails the safety check is shown as plain text (never clickable) with a warning.
function ticketLinkDetail(url) {
    const row = el('div', 'event-detail');
    row.appendChild(el('span', 'event-detail-label', 'Ticket link: '));
    if (!url) {
        row.appendChild(el('span', null, '-'));
        return row;
    }
    const safe = safeTicketUrl(url);
    if (safe) {
        const link = el('a', null, safe);
        link.href = safe;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        row.appendChild(link);
    } else {
        row.appendChild(el('span', null, url + ' '));
        row.appendChild(el('strong', 'ticket-link-warning',
            '⚠ Not an allowed ticketing site. It will NOT be shown to the public. Edit or remove it before approving.'));
    }
    return row;
}

function formatCost(cost) {
    if (cost === null || cost === undefined || Number(cost) === 0) return 'Free';
    return '$' + Number(cost).toFixed(2);
}


// ---------------- View card ----------------
function buildViewCard(event) {
    const id = event.cr301_eventslistid;
    const tab = tabOf(event);
    const card = el('div', 'event-card');

    const header = el('div', 'event-card-header');
    header.appendChild(el('strong', 'event-title', event.cr301_eventname || '(No name)'));
    header.appendChild(el('span', 'event-badge badge-' + tab,
        tab === 'pending' ? 'Awaiting approval' : tab === 'live' ? 'Live' : 'Inactive'));
    card.appendChild(header);

    card.appendChild(detail('Date', formatDate(event.cr301_eventdate)));
    card.appendChild(detail('Category', event.cr301_category || '-'));
    card.appendChild(detail('Cost', formatCost(event.cr301_eventticketcost)));
    card.appendChild(detail('Location', event.cr301_venuelocation || '-'));
    card.appendChild(ticketLinkDetail(event.cr301_eventlink));
    if (event.cr301_eventdescription) {
        card.appendChild(el('p', 'event-description', event.cr301_eventdescription));
    }

    const actions = el('div', 'event-actions');

    if (tab === 'pending') {
        actions.appendChild(button('Approve', 'dash-approve', function () {
            changeEvent(card, id, Object.assign({ cr301_approved: true }, ACTIVE));
        }));
        actions.appendChild(button('Reject', 'dash-reject', function () {
            if (confirm('Reject "' + event.cr301_eventname + '"? It will move to Inactive and stay hidden from the public.')) {
                changeEvent(card, id, Object.assign({ cr301_approved: false }, INACTIVE));
            }
        }));
    }
    if (tab === 'live') {
        actions.appendChild(button('Deactivate', 'dash-secondary', function () {
            changeEvent(card, id, INACTIVE);
        }));
    }
    if (tab === 'inactive') {
        // Approved events go back to Live; never-approved ones go back to the approval queue
        actions.appendChild(button(event.cr301_approved ? 'Activate' : 'Send back to approval', 'dash-secondary', function () {
            changeEvent(card, id, ACTIVE);
        }));
    }

    actions.appendChild(button('Edit', 'dash-edit', function () {
        editingId = id;
        render();
    }));
    actions.appendChild(button('Delete', 'dash-delete', function () {
        if (confirm('Permanently delete "' + event.cr301_eventname + '"? This cannot be undone.')) {
            deleteEvent(card, id);
        }
    }));

    card.appendChild(actions);
    card.appendChild(el('p', 'event-error'));
    return card;
}


// ---------------- Edit card ----------------
function buildEditCard(event) {
    const id = event.cr301_eventslistid;
    const card = el('div', 'event-card is-editing');

    function field(label, input) {
        const wrap = el('label', 'edit-field');
        wrap.appendChild(el('span', 'edit-label', label));
        wrap.appendChild(input);
        card.appendChild(wrap);
        return input;
    }

    const name = field('Event name *', el('input'));
    name.value = event.cr301_eventname || '';
    name.maxLength = 850;

    const date = field('Date and time *', el('input'));
    date.type = 'datetime-local';
    date.value = event.cr301_eventdate ? event.cr301_eventdate.slice(0, 16) : '';

    const category = field('Category', el('input'));
    category.value = event.cr301_category || '';
    category.maxLength = 100;

    const description = field('Description', el('textarea'));
    description.value = event.cr301_eventdescription || '';
    description.maxLength = 2000;

    const cost = field('Cost ($)', el('input'));
    cost.type = 'number';
    cost.min = '0';
    cost.step = '0.01';
    cost.max = '1000';
    cost.value = event.cr301_eventticketcost != null ? event.cr301_eventticketcost : '';

    const venue = field('Location', el('input'));
    venue.value = event.cr301_venuelocation || '';
    venue.maxLength = 100;

    const ticketLink = field('Ticket link (https://...)', el('input'));
    ticketLink.type = 'url';
    ticketLink.maxLength = 500;
    ticketLink.placeholder = 'https://www.eventbrite.com.au/e/...';
    ticketLink.value = event.cr301_eventlink || '';

    const actions = el('div', 'event-actions');
    const error = el('p', 'event-error');

    actions.appendChild(button('Save', 'dash-approve', function () {
        if (!name.value.trim()) { error.textContent = 'Event name is required.'; return; }
        if (!date.value) { error.textContent = 'Date and time are required.'; return; }

        const costValue = cost.value === '' ? 0 : Number(cost.value);
        if (Number.isNaN(costValue) || costValue < 0 || costValue > 1000) { error.textContent = 'Cost must be a number from 0 to 1000.'; return; }

        const linkInput = ticketLink.value.trim();
        const linkValue = linkInput ? safeTicketUrl(linkInput) : '';
        if (linkInput && !linkValue) {
            error.textContent = 'Ticket link must start with https:// and be on one of these sites: ' + TICKET_SITES.join(', ') + '.';
            return;
        }

        changeEvent(card, id, {
            cr301_eventname: name.value.trim(),
            cr301_eventdate: date.value + ':00Z',
            cr301_category: category.value.trim(),
            cr301_eventdescription: description.value.trim(),
            cr301_eventticketcost: costValue,
            cr301_venuelocation: venue.value.trim(),
            cr301_eventlink: linkValue || null      // empty box clears the link
        }, true);
    }));
    actions.appendChild(button('Cancel', 'dash-secondary', function () {
        editingId = null;
        render();
    }));

    card.appendChild(actions);
    card.appendChild(error);
    return card;
}


// ---------------- Save changes / delete ----------------
function setCardBusy(card, busy) {
    card.querySelectorAll('button, input, textarea').forEach(function (node) { node.disabled = busy; });
    card.classList.toggle('is-busy', busy);
}

async function changeEvent(card, id, changes, closeEditor) {
    const error = card.querySelector('.event-error');
    error.textContent = '';
    setCardBusy(card, true);

    try {
        await apiRequest({
            type: 'PATCH',
            url: EVENTS_API + '(' + id + ')',
            headers: { 'If-Match': '*' },   // update only, never create a new record
            data: JSON.stringify(changes)
        });
    } catch (err) {
        console.error('Save failed:', err);
        error.textContent = 'Could not save: ' + errorMessage(err);
        setCardBusy(card, false);
        return;
    }

    const event = allEvents.find(function (e) { return e.cr301_eventslistid === id; });
    if (event) Object.assign(event, changes);
    if (closeEditor) editingId = null;
    render();
}

async function deleteEvent(card, id) {
    const error = card.querySelector('.event-error');
    error.textContent = '';
    setCardBusy(card, true);

    try {
        await apiRequest({ type: 'DELETE', url: EVENTS_API + '(' + id + ')' });
    } catch (err) {
        console.error('Delete failed:', err);
        error.textContent = 'Could not delete: ' + errorMessage(err);
        setCardBusy(card, false);
        return;
    }

    allEvents = allEvents.filter(function (e) { return e.cr301_eventslistid !== id; });
    render();
}


// ---------------- Start ----------------
$(function () {
    document.querySelectorAll('.admin-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            document.querySelectorAll('.admin-tab').forEach(function (t) { t.classList.remove('is-active'); });
            tab.classList.add('is-active');
            currentTab = tab.dataset.tab;
            editingId = null;
            render();
        });
    });

    document.getElementById('admin-search').addEventListener('input', render);

    loadEvents();
});
