var events = (window.eventsData || [])
  .filter(e => e.date && e.date !== "Invalid date")
  .sort((a, b) => new Date(a.date) - new Date(b.date));

// ===== UTILS =====
function pad(n) { return n.toString().padStart(2, "0"); }

function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function getEventsForDate(d) {
  return events.filter(e => {
    return new Date(e.date).toDateString() === d.toDateString();
  });
}

// ===== STATE =====
let current = new Date();
let selectedDate = new Date();

// ELEMENTS
const calendarTitleEl = document.getElementById("calendarTitle");
const calendarBodyEl = document.getElementById("calendarBody");
const eventsTitleEl = document.getElementById("eventsTitle");
const eventsListEl = document.getElementById("eventsList");

// ===== NAV BUTTONS =====
document.getElementById("prevMonthBtn").onclick = () => {
  current.setMonth(current.getMonth() - 1);
  renderCalendar();
};

document.getElementById("nextMonthBtn").onclick = () => {
  current.setMonth(current.getMonth() + 1);
  renderCalendar();
};

document.getElementById("todayBtn").onclick = () => {
  selectedDate = new Date();
  current = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  renderCalendar();
  renderEvents();
};

// CLICK EVENT CARD → JUMP TO CALENDAR
function goToEventDate(el) {
  const dateStr = el.getAttribute("data-date");
  if (!dateStr) return;

  const eventDate = new Date(dateStr);

  selectedDate = eventDate;
  current = new Date(eventDate.getFullYear(), eventDate.getMonth(), 1);

  renderCalendar();
  renderEvents();

  // Smooth scroll
  document.querySelector(".calendar-app").scrollIntoView({
    behavior: "smooth"
  });
}

// ===== RENDER CALENDAR =====
function renderCalendar() {
  const year = current.getFullYear();
  const month = current.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  calendarTitleEl.textContent =
    current.toLocaleDateString("en-AU", {
      month: "long",
      year: "numeric"
    });

  calendarBodyEl.innerHTML = "";

  let date = 1;

  for (let i = 0; i < 6; i++) {
    let row = document.createElement("tr");

    for (let j = 0; j < 7; j++) {
      let cell = document.createElement("td");

      if (i === 0 && j < firstDay) {
        cell.innerHTML = "";
      } else if (date > daysInMonth) {
        break;
      } else {
        let currentDate = new Date(year, month, date);
        let dayEvents = getEventsForDate(currentDate);

        let html = `<div><strong>${date}</strong></div>`;

        if (dayEvents.length > 0) {
          html += `<div style="font-size:10px;margin-top:5px;">`;

          dayEvents.forEach(e => {
            html += `
              <div style="
                background:#4caf50;
                color:white;
                padding:2px;
                margin-top:2px;
                border-radius:3px;
                overflow:hidden;
                white-space:nowrap;
                text-overflow:ellipsis;
              ">
                ${e.name}
              </div>
            `;
          });

          html += `</div>`;
          cell.style.background = "#e8f5e9";
        }

        if (selectedDate.toDateString() === currentDate.toDateString()) {
          cell.style.border = "2px solid #2e7d32";
        }

        cell.innerHTML = html;

        cell.onclick = () => {
          selectedDate = currentDate;
          renderEvents();
          renderCalendar();
        };

        date++;
      }

      row.appendChild(cell);
    }

    calendarBodyEl.appendChild(row);
  }
}

// ===== RENDER EVENTS =====
function renderEvents() {
  const list = getEventsForDate(selectedDate);

  const categoryFilter = document.getElementById("filterCategory").value;
  const priceFilter = document.getElementById("filterPrice").value;

  const filtered = list.filter(e => {
    if (categoryFilter && e.category !== categoryFilter) return false;
    if (priceFilter === "free" && e.price != 0) return false;
    if (priceFilter === "paid" && e.price == 0) return false;
    return true;
  });

  eventsTitleEl.textContent =
    "Events on " + selectedDate.toDateString();

  eventsListEl.innerHTML = "";

  if (filtered.length === 0) {
    eventsListEl.innerHTML = "<p>No events found</p>";
    return;
  }

  filtered.forEach(e => {
    const div = document.createElement("div");

    div.innerHTML = `
      <h4>${e.name}</h4>
      <p><strong>Date:</strong> ${new Date(e.date).toLocaleDateString()}</p>
      <p><strong>Time:</strong> ${e.time}</p>
      <p><strong>Venue:</strong> ${e.venue}</p>
      <p><strong>Category:</strong> ${e.category}</p>
      <p><strong>Price:</strong> $${e.price}</p>
      <button onclick="alert('Ticket for ${e.name}')">Buy</button>
    `;

    div.style.border = "1px solid #ddd";
    div.style.padding = "10px";
    div.style.margin = "10px 0";

    eventsListEl.appendChild(div);
  });
}


// ===== EXPORT EVENTS =====
function initExportEvents() {
  const exportButton = document.getElementById("exportEventsBtn");

  if (!exportButton) return;

  exportButton.addEventListener("click", function () {
    
  const allEvents = window.eventsData || [];

  // Read the month currently displayed by the calendar
  const calendarTitle = document
    .getElementById("calendarTitle")
    ?.textContent.trim();

  const match = calendarTitle?.match(/^([A-Za-z]+)\s+(\d{4})$/);

  if (!match) {
    alert("Unable to determine the current calendar month.");
    return;
  }

  const displayedMonth = new Date(`${match[1]} 1, ${match[2]}`);

  if (Number.isNaN(displayedMonth.getTime())) {
    alert("Invalid calendar month.");
    return;
  }

  const year = displayedMonth.getFullYear();
  const month = String(displayedMonth.getMonth() + 1).padStart(2, "0");
  const monthPrefix = `${year}-${month}`;

  const events = allEvents.filter(event =>
    typeof event.date === "string" &&
    event.date.startsWith(monthPrefix)
  );


    if (!events.length) {
      alert("No events available to export.");
      return;
    }

    // Columns to export
    const columns = [
      { key: "name", label: "Event Name" },
      { key: "date", label: "Date" },
      { key: "time", label: "Time" },
      { key: "description", label: "Description" },
      { key: "price", label: "Price" },
      { key: "category", label: "Category" },
      { key: "venue", label: "Venue" }
    ];

    // Escape values for CSV
    function escapeCSV(value) {
      let text = value == null ? "" : String(value);

      // Prevent Excel from interpreting user-controlled text as a formula
      if (/^[\t\r ]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    }

    const header = columns
      .map(column => escapeCSV(column.label))
      .join(",");

    const rows = events.map(event =>
      columns
        .map(column => escapeCSV(event[column.key]))
        .join(",")
    );

    // BOM helps Excel recognize UTF-8 characters
    const csvContent = "\uFEFF" + [header, ...rows].join("\r\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "event-list.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  });
}

// FILTERS
document.getElementById("filterCategory").onchange = renderEvents;
document.getElementById("filterPrice").onchange = renderEvents;

// INIT
(function () {
  current = new Date();
  selectedDate = new Date();

  renderCalendar();
  renderEvents();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initExportEvents);
  } else {
    initExportEvents();
  }
})();