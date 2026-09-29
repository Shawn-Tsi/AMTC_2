// Read URL parameters
const params = new URLSearchParams(window.location.search);
const selectedCategory = params.get("category");
const selectedDateParam = params.get("date");

// ===== SAMPLE EVENTS =====
const events = [
  { id: 1, name: "Summer Music Festival", date: "2026-03-08", time: "7:30 PM", venue: "Adelaide Oval", city: "Adelaide, SA", category: "Music", price: "From $89", status: "On sale now" },
  { id: 2, name: "Comedy Night Live", date: "2026-03-08", time: "9:00 PM", venue: "Thebarton Theatre", city: "Adelaide, SA", category: "Comedy", price: "From $49", status: "Limited tickets" },
  { id: 3, name: "Tech Conference 2026", date: "2026-03-12", time: "9:00 AM", venue: "Adelaide Convention Centre", city: "Adelaide, SA", category: "Conference", price: "From $299", status: "Early bird" },
  { id: 4, name: "Family Fun Day", date: "2026-03-20", time: "11:00 AM", venue: "Rymill Park", city: "Adelaide, SA", category: "Family", price: "Free", status: "Free event" },
  { id: 5, name: "Art & Wine Evening", date: "2026-04-02", time: "6:30 PM", venue: "Art Gallery of SA", city: "Adelaide, SA", category: "Arts", price: "From $59", status: "On sale now" },
  { id: 6, name: "Local Startup Pitch Night", date: "2026-04-15", time: "5:30 PM", venue: "Stone & Chalk", city: "Adelaide, SA", category: "Business", price: "Free", status: "Registration required" }
];

// ===== UTILITIES =====
function pad(n) { return n.toString().padStart(2, "0"); }

function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function formatAusDate(d) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function getEventsForDate(d) { return events.filter(e => e.date === dateKey(d)); }
function hasEventsForDate(d) { return events.some(e => e.date === dateKey(d)); }

// ===== STATE =====
let current = new Date();
let selectedDate = new Date();

const calendarTitleEl = document.getElementById("calendarTitle");
const calendarBodyEl = document.getElementById("calendarBody");
const eventsTitleEl = document.getElementById("eventsTitle");
const eventsSubtitleEl = document.getElementById("eventsSubtitle");
const eventsListEl = document.getElementById("eventsList");

document.getElementById("prevMonthBtn").addEventListener("click", () => {
  current = new Date(current.getFullYear(), current.getMonth() - 1, 1);
  renderCalendar();
});

document.getElementById("nextMonthBtn").addEventListener("click", () => {
  current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
  renderCalendar();
});

document.getElementById("todayBtn").addEventListener("click", () => {
  const today = new Date();
  current = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = today;
  renderCalendar();
  renderEventsForSelectedDate();
});

// ===== RENDER CALENDAR =====
function renderCalendar() {
  const year = current.getFullYear();
  const month = current.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const firstDayIndex = firstOfMonth.getDay();
  const daysInMonth = lastOfMonth.getDate();

  const prevLast = new Date(year, month, 0);
  const daysInPrevMonth = prevLast.getDate();

  calendarTitleEl.textContent = firstOfMonth.toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric"
  });

  calendarBodyEl.innerHTML = "";

  let dayCounter = 1;
  let nextMonthDay = 1;

  for (let row = 0; row < 6; row++) {
    const tr = document.createElement("tr");

    for (let col = 0; col < 7; col++) {
      const td = document.createElement("td");
      const inner = document.createElement("div");
      inner.className = "day-cell-inner";

      let displayDay;
      let cellDate;
      let isOutside = false;

      const cellIndex = row * 7 + col;

      if (cellIndex < firstDayIndex) {
        displayDay = daysInPrevMonth - (firstDayIndex - 1 - cellIndex);
        cellDate = new Date(year, month - 1, displayDay);
        isOutside = true;
      } else if (dayCounter > daysInMonth) {
        displayDay = nextMonthDay++;
        cellDate = new Date(year, month + 1, displayDay);
        isOutside = true;
      } else {
        displayDay = dayCounter++;
        cellDate = new Date(year, month, displayDay);
      }

      const dayNumber = document.createElement("div");
      dayNumber.className = "day-number";
      if (isOutside) dayNumber.classList.add("day-outside");
      dayNumber.textContent = displayDay;
      inner.appendChild(dayNumber);

      const today = new Date();
      if (
        cellDate.getFullYear() === today.getFullYear() &&
        cellDate.getMonth() === today.getMonth() &&
        cellDate.getDate() === today.getDate()
      ) {
        td.classList.add("day-today");
      }

      if (
        cellDate.getFullYear() === selectedDate.getFullYear() &&
        cellDate.getMonth() === selectedDate.getMonth() &&
        cellDate.getDate() === selectedDate.getDate()
      ) {
        td.classList.add("day-selected");
      }

      if (hasEventsForDate(cellDate)) {
        td.classList.add("day-has-events");
      }

      td.appendChild(inner);

      td.addEventListener("click", () => {
        selectedDate = cellDate;
        renderCalendar();
        renderEventsForSelectedDate();
      });

      tr.appendChild(td);
    }

    calendarBodyEl.appendChild(tr);
  }
}

// ===== RENDER EVENTS =====
function renderEventsForSelectedDate() {
  const list = getEventsForDate(selectedDate);

  // Read filters
  const categoryFilter = document.getElementById("filterCategory").value;
  const priceFilter = document.getElementById("filterPrice").value;

  // Apply filters
  const filtered = list.filter(event => {
    let ok = true;

    if (categoryFilter && event.category !== categoryFilter) ok = false;

    if (priceFilter === "free" && event.price.toLowerCase() !== "free") ok = false;
    if (priceFilter === "paid" && event.price.toLowerCase() === "free") ok = false;

    return ok;
  });

  // Update titles
  eventsTitleEl.textContent = "Events on " + selectedDate.toLocaleDateString("en-AU", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  eventsSubtitleEl.textContent = selectedDate.toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric"
  });

  eventsListEl.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No events match your filters.";
    eventsListEl.appendChild(empty);
    return;
  }

  filtered
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""))
    .forEach(event => {
      const card = document.createElement("div");
      card.className = "event-card";

      const main = document.createElement("div");
      main.className = "event-main";

      const name = document.createElement("div");
      name.className = "event-name";
      name.textContent = event.name;

      const meta = document.createElement("div");
      meta.className = "event-meta";
      meta.textContent = `${event.time} • ${event.venue} • ${event.city}`;

      const tags = document.createElement("div");
      tags.className = "event-tags";

      if (event.category) {
        const tagCat = document.createElement("span");
        tagCat.className = "tag tag-primary";
        tagCat.textContent = event.category;
        tags.appendChild(tagCat);
      }

      const tagDate = document.createElement("span");
      tagDate.className = "tag";
      tagDate.textContent = formatAusDate(selectedDate);
      tags.appendChild(tagDate);

      main.appendChild(name);
      main.appendChild(meta);
      main.appendChild(tags);

      const cta = document.createElement("div");
      cta.className = "event-cta";

      const price = document.createElement("div");
      price.className = "event-price";
      price.textContent = event.price || "See tickets";

      const status = document.createElement("div");
      status.className = "event-status";
      status.textContent = event.status || "Tickets available";

      const btn = document.createElement("button");
      btn.className = "btn btn-primary";
      btn.textContent = "Buy tickets";

      btn.addEventListener("click", () => {
        alert(`You clicked tickets for: ${event.name}`);
      });

      cta.appendChild(price);
      cta.appendChild(status);
      cta.appendChild(btn);

      card.appendChild(main);
      card.appendChild(cta);

      eventsListEl.appendChild(card);
    });
}

//--INITIAL RENDERING--//
(function init() {
  const today = new Date();

  if (selectedDateParam) {
    const [y, m, d] = selectedDateParam.split("-").map(Number);
    selectedDate = new Date(y, m - 1, d);
    current = new Date(y, m - 1, 1);
  } else {
    selectedDate = today;
    current = new Date(today.getFullYear(), today.getMonth(), 1);
  }

  if (selectedCategory) {
    document.getElementById("filterCategory").value = selectedCategory;
  }

  renderCalendar();
  renderEventsForSelectedDate();

  //ADD AUTO-SCROLL
  setTimeout(() => {
    window.scrollTo({
      top: document.querySelector(".calendar-app").offsetTop,
      behavior: "smooth"
    });
  }, 200);
})();