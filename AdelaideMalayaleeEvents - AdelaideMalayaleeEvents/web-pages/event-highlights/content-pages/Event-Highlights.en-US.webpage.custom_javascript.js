// =====================================================
// EVENT CALENDAR
// Draws a month calendar, marks dates that have events, and lists the
// events for the selected date on the right.
// =====================================================

// All events, oldest first. Events without a usable date are dropped,
// because they cannot be placed on the calendar.
var events = (window.eventsData || [])
  .filter(e => e.date && e.date !== "Invalid date")
  .sort((a, b) => new Date(a.date) - new Date(b.date));

// ===== HELPERS =====

// Adds a leading zero: pad(5) -> "05"
function pad(n) { return n.toString().padStart(2, "0"); }

// ===== TICKET LINK =====
// Ticketing sites we link to. A link to any other site is never shown.
// KEEP THIS LIST THE SAME in Contact Us and Admin Dashboard.
// Subdomains count too: "www.eventbrite.com.au" matches "eventbrite.com.au".
const TICKET_SITES = [
  "eventbrite.com", "eventbrite.com.au",
  "trybooking.com",
  "humanitix.com",
  "ticketek.com.au",
  "ticketmaster.com.au",
  "moshtix.com.au",
  "oztix.com.au",
  "eventfinda.com.au"
];

// Returns the safe, normalised link, or null if it must not be shown.
// This check runs on every page view, so even a link that got into the database
// some other way (e.g. a direct Web API call) is never displayed.
function safeTicketUrl(url) {
  if (typeof url !== "string") return null;
  url = url.trim();
  // plain ASCII only, no spaces or backslashes: blocks hidden characters, look-alike letters and parser tricks
  if (!url || url.length > 500 || !/^[\x21-\x5b\x5d-\x7e]+$/.test(url)) return null;
  let parsed;
  try { parsed = new URL(url); } catch (e) { return null; }
  if (parsed.protocol !== "https:") return null;              // no http:, javascript:, data: ...
  if (parsed.username || parsed.password) return null;        // no "https://eventbrite.com@evil.com" tricks
  if (parsed.port) return null;                               // no unusual ports
  const host = parsed.hostname.toLowerCase();
  const allowed = TICKET_SITES.some(function (site) {
    return host === site || host.endsWith("." + site);
  });
  return allowed ? parsed.href : null;
}

// Builds a "Get tickets" link to the event's ticketing site,
// or returns null when the event has no safe link.
function makeTicketLink(url) {
  if (!url) return null;
  // The calendar data comes through Liquid's escape filter, which turns & into &amp;.
  // A textarea decodes those entities back into the real URL.
  const decoder = document.createElement("textarea");
  decoder.innerHTML = url;
  const clean = safeTicketUrl(decoder.value);
  if (!clean) return null;

  const link = document.createElement("a");
  link.href = clean;
  link.target = "_blank";                  // open the ticketing site in a new tab
  link.rel = "noopener noreferrer";        // the ticketing site can't control this page
  link.className = "ticket-btn";
  link.textContent = "Get tickets";
  link.onclick = function (e) { e.stopPropagation(); };   // don't trigger the card's own click
  return link;
}

// Turns a Date into "yyyy-MM-dd" text (not used at the moment)
function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

// Returns the events that fall on the same day as d (time is ignored)
function getEventsForDate(d) {
  return events.filter(e => {
    return new Date(e.date).toDateString() === d.toDateString();
  });
}

// ===== STATE =====
// current:      which month the calendar is showing
// selectedDate: which day is highlighted and listed on the right
let current = new Date();
let selectedDate = new Date();

// ===== PAGE ELEMENTS =====
const calendarTitleEl = document.getElementById("calendarTitle"); // "October 2026"
const calendarBodyEl = document.getElementById("calendarBody");   // <tbody> of day cells
const eventsTitleEl = document.getElementById("eventsTitle");     // "Events on ..."
const eventsListEl = document.getElementById("eventsList");       // event details list

// ===== MONTH BUTTONS =====

// Previous month
document.getElementById("prevMonthBtn").onclick = () => {
  current.setMonth(current.getMonth() - 1);
  renderCalendar();
};

// Next month
document.getElementById("nextMonthBtn").onclick = () => {
  current.setMonth(current.getMonth() + 1);
  renderCalendar();
};

// Today: select today's date and jump back to this month
document.getElementById("todayBtn").onclick = () => {
  selectedDate = new Date();
  current = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  renderCalendar();
  renderEvents();
};

// ===== GALLERY CARD CLICK =====
// Called by onclick="goToEventDate(this)" on each event card in the HTML.
// Reads the card's data-date, shows that month, selects that day,
// then scrolls down to the calendar.
function goToEventDate(el) {
  const dateStr = el.getAttribute("data-date");
  if (!dateStr) return;

  const eventDate = new Date(dateStr);

  selectedDate = eventDate;
  current = new Date(eventDate.getFullYear(), eventDate.getMonth(), 1);

  renderCalendar();
  renderEvents();

  document.querySelector(".calendar-app").scrollIntoView({
    behavior: "smooth"
  });
}

// ===== DRAW THE CALENDAR =====
// Rebuilds the whole month grid each time it is called.
function renderCalendar() {
  const year = current.getFullYear();
  const month = current.getMonth(); // 0 = January

  // Weekday of the 1st (0 = Sunday, matching the Sun-first table header)
  const firstDay = new Date(year, month, 1).getDay();
  // Day 0 of next month = last day of this month, e.g. 31
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  calendarTitleEl.textContent =
    current.toLocaleDateString("en-AU", {
      month: "long",
      year: "numeric"
    });

  // Clear the old month before drawing the new one
  calendarBodyEl.innerHTML = "";

  let date = 1; // next day number to write

  // Up to 6 weeks (rows) x 7 days (columns)
  for (let i = 0; i < 6; i++) {
    let row = document.createElement("tr");

    for (let j = 0; j < 7; j++) {
      let cell = document.createElement("td");

      if (i === 0 && j < firstDay) {
        // Empty cells before the 1st of the month
        cell.innerHTML = "";
      } else if (date > daysInMonth) {
        // Month finished: stop filling this row
        break;
      } else {
        let currentDate = new Date(year, month, date);
        let dayEvents = getEventsForDate(currentDate);

        let html = `<div><strong>${date}</strong></div>`;

        // Day has events: list their names as green labels
        // and give the cell a light green background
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

        // Dark green border on the selected day
        if (selectedDate.toDateString() === currentDate.toDateString()) {
          cell.style.border = "2px solid #2e7d32";
        }

        cell.innerHTML = html;

        // Clicking a day selects it. currentDate is declared with let
        // inside the loop, so each cell remembers its own date.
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

// ===== LIST EVENTS FOR THE SELECTED DAY =====
// Shows the selected day's events on the right, after applying
// the category and price dropdowns.
function renderEvents() {
  const list = getEventsForDate(selectedDate);

  // "" means "All" for both dropdowns
  const categoryFilter = document.getElementById("filterCategory").value;
  const priceFilter = document.getElementById("filterPrice").value;

  // Keep an event only if it passes both dropdowns.
  // != and == (not !==) so a price of "0" text also counts as free.
  const filtered = list.filter(e => {
    if (categoryFilter && e.category !== categoryFilter) return false;
    if (priceFilter === "free" && e.price != 0) return false;
    if (priceFilter === "paid" && e.price == 0) return false;
    return true;
  });

  eventsTitleEl.textContent =
    "Events on " + selectedDate.toDateString();

  // Clear the previous list
  eventsListEl.innerHTML = "";

  if (filtered.length === 0) {
    eventsListEl.innerHTML = "<p>No events found</p>";
    return;
  }

  // One box per event
  filtered.forEach(e => {
    const div = document.createElement("div");

    div.innerHTML = `
      <h4>${e.name}</h4>
      <p><strong>Date:</strong> ${new Date(e.date).toLocaleDateString()}</p>
      <p><strong>Time:</strong> ${e.time}</p>
      <p><strong>Venue:</strong> ${e.venue}</p>
      <p><strong>Category:</strong> ${e.category}</p>
      <p><strong>Price:</strong> $${e.price}</p>
    `;

    // "Get tickets" goes to the event's ticketing site; events without a link get no button
    const ticketLink = makeTicketLink(e.ticketUrl);
    if (ticketLink) div.appendChild(ticketLink);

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

// ===== FILTER DROPDOWNS =====
// Changing either dropdown redraws the list straight away
document.getElementById("filterCategory").onchange = renderEvents;
document.getElementById("filterPrice").onchange = renderEvents;

// ===== START =====
// Runs once when the page loads: show this month with today selected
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

// =========================================
// Part 2: Gallery
//===========================================

//*********safeAjax Helper from contact-us JS*********
function safeAjax(options, onSuccess, onError){
   function sendWithToken(token){
    try{

      options.headers ={};
      options.headers['__RequestVerificationToken'] = token;
      const saveRequest = $.ajax(options);
      // saved by the server? yes: call onSuccess(), no: display the message
      saveRequest.done(onSuccess);// 
      saveRequest.fail(onError);//
      }catch(err){// when $.ajax(options) crash
        console.error('$.ajax() failed to load',err);
        onError(err);
      }
   }

   // ask the token 
   const tokenRequest = shell.getTokenDeferred(); 
   // token returned? yes: create the API with it, no: display error 
   tokenRequest.done(sendWithToken);//.done(): jQuery function, register the function
   tokenRequest.fail(onError);
}
//*******End of safeAjax() helper************ 

//******PART 2's Settings, States and Elements************
const GALLERY_PAGE_SIZE = 6;
let galleryPage = 1;            // which page of the gallery is showing
let galleryCategories = [];     // the real categories, filled in by loadCategories()
// value: what JS reads, label:what the user sees, order:the FetchXML sort
const GALLERY_SORTS = [
    { value: 'date-desc', label: 'Date (newest first)', order: '<order attribute="cr301_eventdate" descending="true" /><order attribute="cr301_eventname" />' },
    { value: 'date',      label: 'Date (oldest first)', order: '<order attribute="cr301_eventdate" /><order attribute="cr301_eventname" />' },
    { value: 'title',     label: 'Title (A–Z)',         order: '<order attribute="cr301_eventname" /><order attribute="cr301_eventdate" />' }
];

const galleryForm = document.getElementById('galleryFilters');
const galleryGridEl = document.getElementById('galleryGrid');
const galleryStatusEl = document.getElementById('galleryStatus');
const galleryInfoEl = document.getElementById('galleryInfo');
const applyFiltersBtn = document.getElementById('applyFiltersBtn');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const prevPageBtn = document.getElementById('prevPageBtn');
const nextPageBtn = document.getElementById('nextPageBtn');
const signedIn = document.getElementById('gallerySignedIn').getAttribute('data-signed-in') === 'yes';
const photoInput = document.getElementById('photoInput');
let photoEventId = '';      // which event the chosen photos belong to
let photoEventName = '';

// same checks as the flyer: JPG or PNG, at most 5 MB
function photoProblem(file){

  if(file.type !== 'image/jpeg' && file.type !== 'image/png'){
    return 'must be a JPG or PNG image.';
  }
  if(file.size > 5 * 1024 * 1024){
    return 'must be 5 MB or smaller.';
  }
  return '';
}
// called by a card's "Add photos" button
function chooseFilesFor(row){
  photoEventId = row.cr301_eventslistid;
  photoEventName = row.cr301_eventname;
  photoInput.value = '';     // so choosing the same file again still counts as a change
  photoInput.click();        // opens the file picker
}

// runs after the person picks files
photoInput.onchange = function(){
    const files = photoInput.files;
    if(files.length > 5){
      galleryStatusEl.textContent = 'Please choose at most 5 photos at a time.';
      return;
    }
    for(let i = 0; i < files.length; i++){
      const problem = photoProblem(files[i]);
        if(problem !== ''){
          galleryStatusEl.textContent = files[i].name + ' ' + problem;
          return;
        }
    }
    uploadPhoto(files, 0);
};

// uploads files[index], then calls itself for the next one
function uploadPhoto(files, index){

  if(index >= files.length){
    galleryStatusEl.textContent = files.length + ' photo(s) added. Thank you!';
    return;
  }
  galleryStatusEl.textContent = 'Uploading photo ' + (index + 1) + ' of ' + files.length + '...';
  
  const reader = new FileReader();
  reader.onload = function(){
    const dataUrl = reader.result;
    const record = {
      cr301_name: photoEventName + ' photo',
      cr301_photo: dataUrl.substring(dataUrl.indexOf(',') + 1)
    };
    // the name has "@" and "." in it, so it needs square brackets, not a dot
    record['cr301_Event@odata.bind'] = '/cr301_eventslists(' + photoEventId + ')';
    const settings = {
      type: 'POST',
      url: '/_api/cr301_eventphotos',
      contentType: 'application/json',
      data: JSON.stringify(record)
    };
    
    // handler 1: when this photo is saved: upload the next one
    function onPhotoSaved(){
      uploadPhoto(files, index + 1);
    }

    // handler 2: when this photo fails: stop and tell the user which one
    function onPhotoFailed(xhr){
      console.error('Photo upload failed: ', xhr.status, xhr.responseText);
      galleryStatusEl.textContent = 'Sorry, photo ' + (index + 1) + ' could not be added. Please try again.';
    }
    safeAjax(settings, onPhotoSaved, onPhotoFailed);
  };

    reader.readAsDataURL(files[index]);
  }

  // Photo viewer: a <div> that starts hidden; clicking a thumbnail shows it
  // it uses an array of image addresses as src of <img>
  // "thumb.onclick" in makeGalleryCard() calls loadPhotos(), 
  // loadPhotos() builds the urls list, then calls openViewer(urls)
  // openViewer(urls) calls showViewerImage()
  
  const viewerEl = document.getElementById('photoViewer');// the outer <div>
  const viewerImg = document.getElementById('viewerImg'); // the <img> 
  const viewerCount = document.getElementById('viewerCount');
  let viewerUrls = [];
  let viewerIndex = 0;

  function showViewerImage(){
    // set which image the <img> should show, works as HTML attribute 'src'
    viewerImg.src = viewerUrls[viewerIndex];
    // show the image number among all being displayed: e.g. 1/5 
    viewerCount.textContent = (viewerIndex + 1) + ' / ' + viewerUrls.length;
  }

  function openViewer(urls){
    viewerUrls = urls;
    viewerIndex = 0;// start from the first photo
    viewerEl.hidden = false;// <div> photo-viewer turned visible
    if(urls.length === 0){
      viewerImg.removeAttribute('src');
      viewerCount.textContent = 'No photos yet';
      return;
    }
    showViewerImage();
  }

  // step is -1 (back) or 1 (forward); going past either end wraps round
  function moveViewer(step){
    if(viewerUrls.length === 0){
      return;
    }
    viewerIndex = viewerIndex + step;
    if(viewerIndex < 0){
      viewerIndex = viewerUrls.length - 1;
    }
    if(viewerIndex >= viewerUrls.length){
      viewerIndex = 0;
    }
    showViewerImage();
  }

  document.getElementById('viewerPrev').onclick = function(){ moveViewer(-1); };
  document.getElementById('viewerNext').onclick = function(){ moveViewer(1); };
  document.getElementById('viewerClose').onclick = function(){ viewerEl.hidden = true; };

  function loadPhotos(row){
    
    // step 1. prepare
    const eventId = row.cr301_eventslistid;
    const urls = [];

    // step 2. add flyer, 
    if(row.cr301_flyer){// does the event have a flyer?
      // push flyer from event's own row, 1 event, 1 flyer
      // flyer will be the first in the list
      urls.push('/_api/cr301_eventslists(' + eventId + ')/cr301_flyer/$value?size=full');
    }

    // step 3. build string for fetching photos by the event's id
    const xml = 
    '<fetch>' +
      '<entity name="cr301_eventphoto">' +
          '<attribute name="cr301_eventphotoid" />' +
          '<order attribute="createdon" />' +
          '<filter type="and">' +
            '<condition attribute="cr301_event" operator="eq" value="' + xmlEscape(eventId) + '" />' +
            '<condition attribute="statecode" operator="eq" value="0" />' +
          '</filter>' +
      '</entity>' +
    '</fetch>';

    // step 4. build the request based on the string
    // a GET request
    const settings = {
      type : 'GET',
      url: '/_api/cr301_eventphotos?fetchXml=' + encodeURIComponent(xml)
    };
    
    // step 5-handler1: what to do when the list arrived
    function onPhotosLoaded(data){
      for(let i = 0; i < data.value.length; i++){
        const photoId = data.value[i].cr301_eventphotoid;
        const photoUrl = '/_api/cr301_eventphotos(' + photoId + ')/cr301_photo/$value?size=full';
        urls.push(photoUrl);
      }
      openViewer(urls);
    }

    // step 5- handler2: what to do when the list failed to be fetched
    function onPhotosFailed(xhr){
      console.error('Photos could not be loaded: ', xhr.status);
      openViewer(urls);     // still show the flyer, if there is one
    }

    // step 5. send the request, register the handler for each case
    safeAjax(settings, onPhotosLoaded, onPhotosFailed);
  }

  //*******PART 2's HELPERs ****************************

  // xml helper to prevent special characters from affecting xml
  function xmlEscape(text){
    let safe = String(text);
    safe = safe.replaceAll('&', '&amp;');
    safe = safe.replaceAll('<', '&lt;');
    safe = safe.replaceAll('>', '&gt;');
    safe = safe.replaceAll('"', '&quot;');
    safe = safe.replaceAll("'", '&apos;');
    return safe;
  }

  // For the period when the admin modified the the name(s) of category 
  // but the user has loaded the older version. 
  function isCategoryKnown(name){
    for(let i = 0;i < galleryCategories.length; i++){
      if(galleryCategories[i] === name){
        return true;
      }
    }
    return false;
  }

  // for sorting, convert the selected sorting option into FetchXML tags
  function getSortOrderXML(sort){
    for(let i=0;i<GALLERY_SORTS.length; i++){
      if(GALLERY_SORTS[i].value === sort){
        return GALLERY_SORTS[i].order;//read the fetchXML filed
      }
    }
    return GALLERY_SORTS[0].order;// the default 
  }


//************END of HELPERs */

//*******PART 2's Functions ******************

// --------Category SECTION-------------

// handler 1 for loadCategories()
function onCategoriesLoaded(data){
  // called when result came back
  const select = document.getElementById('f_category');// select the drop down
  for(let i = 0; i < data.value.length; i++){
    const name = data.value[i].cr301_category;
    galleryCategories.push(name);

    // create option to HTML
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    select.appendChild(option);
  }
  loadGallery();// when ready, load the gallery page
}

// handler 2 for loadCategories()
function onCategoriesFailed(err){
  console.error('Categories could not be loaded');
  loadGallery();// load the gallery without category choices
}

// create API request, ask for each category and fill in the drop down
function loadCategories(){
  const xml =
        '<fetch distinct="true">' +
          '<entity name="cr301_eventslist">' +
            '<attribute name="cr301_category" />' +
            '<order attribute="cr301_category" />' +
            '<filter type="and">' +
              '<condition attribute="statecode" operator="eq" value="0" />' +
              '<condition attribute="cr301_approved" operator="eq" value="1" />' +
              '<condition attribute="cr301_category" operator="not-null" />' +
            '</filter>' +
          '</entity>' +
        '</fetch>';

    const settings = {
        type: 'GET',
        url: '/_api/cr301_eventslists?fetchXml=' + encodeURIComponent(xml)
    };
    safeAjax(settings, onCategoriesLoaded, onCategoriesFailed);
}



//---------END of Category-Part 2----------

//--------Sorting SECTION----------------------
// build the options in HTML
function fillSortOptions(){
  // samely, specify which list element
  const select = document.getElementById('f_sort');
  for(let i=0; i<GALLERY_SORTS.length; i++){
    const option = document.createElement('option');
    option.value = GALLERY_SORTS[i].value;
    option.textContent = GALLERY_SORTS[i].label;
    select.appendChild(option);
  }
}
// read what user 


// build the query based on user's choice
// Read the filter bar and turn it into one FetchXML text for the current page
function buildGalleryFetchXml() {
    // read the form
    let category = document.getElementById('f_category').value;
    let price = document.getElementById('f_price').value;
    let from = document.getElementById('f_from').value;     // "2026-06-05" or ""
    let to = document.getElementById('f_to').value;
    const sort = document.getElementById('f_sort').value;

    
    // sort: look it up in GALLERY_SORTS 
    const orderXml = getSortOrderXML(sort);

    // conditions: always Active and approved (past and upcoming); the rest only when chosen
    let conditionsXml =
        '<condition attribute="statecode" operator="eq" value="0" />' +
        '<condition attribute="cr301_approved" operator="eq" value="1" />' +
        '<condition attribute="cr301_eventdate" operator="not-null" />';
    if (category !== '') {
      conditionsXml = conditionsXml + '<condition attribute="cr301_category" operator="eq" value="' + xmlEscape(category) + '" />';
    }
    if (price === 'free') {
      conditionsXml = conditionsXml + '<condition attribute="cr301_eventticketcost" operator="eq" value="0" />';
    }
    if (price ==='paid'){
      conditionsXml = conditionsXml + '<condition attribute="cr301_eventticketcost" operator="gt" value="0" />';
    }
    if (from !== '') {
        conditionsXml = conditionsXml + '<condition attribute="cr301_eventdate" operator="on-or-after" value="' + xmlEscape(from) + '" />';
    }
    if (to !== '') {
      conditionsXml = conditionsXml + '<condition attribute="cr301_eventdate" operator="on-or-before" value="' + xmlEscape(to) + '" />';
    }

    // Final construct
    return '<fetch count="' + GALLERY_PAGE_SIZE + '" page="' + galleryPage + '" returntotalrecordcount="true">' +
             '<entity name="cr301_eventslist">' +
               '<attribute name="cr301_eventname" />' +
               '<attribute name="cr301_eventdate" />' +
               '<attribute name="cr301_eventdescription" />' +
               '<attribute name="cr301_category" />' +
               '<attribute name="cr301_eventticketcost" />' +
               '<attribute name="cr301_venuelocation" />' +
               '<attribute name="cr301_eventlink" />' +
               '<attribute name="cr301_flyer" />' +
               orderXml +
               '<filter type="and">' + conditionsXml + '</filter>' +
             '</entity>' +
           '</fetch>';
}
 
// handler 1 for loadGallery(), when the server answered with up to 6 events
function onGalleryLoaded(data) {
  setGalleryBusy(false);

  const rows = data.value;
  const total = data['@odata.count'];
  const more = data['@Microsoft.Dynamics.CRM.morerecords'];

  galleryGridEl.innerHTML = '';                 // remove the old cards
  for (let i = 0; i < rows.length; i++) {
      galleryGridEl.appendChild(makeGalleryCard(rows[i]));
  }

  if (rows.length === 0) {
      galleryStatusEl.textContent = 'No events match these filters.';
  } else {
      galleryStatusEl.textContent = '';
  }
  showGalleryPager(total, more);                
}

// handler 2 for loadGallery(): when the request failed (no token, server error, no internet...)
function onGalleryFailed(err) {
  setGalleryBusy(false);
  console.error('Gallery could not be loaded', err);
  galleryGridEl.innerHTML = '';
  galleryInfoEl.textContent = '';
  galleryStatusEl.textContent = 'Sorry, the events could not be loaded. Please refresh the page.';
}
// ask the Web API for one page of events
function loadGallery() {
  setGalleryBusy(true);
  galleryStatusEl.textContent = 'Loading events...';

  const settings = {
    type: 'GET',
    url: '/_api/cr301_eventslists?fetchXml=' + encodeURIComponent(buildGalleryFetchXml())
  };
  safeAjax(settings, onGalleryLoaded, onGalleryFailed);
}





// One event → one card element
function makeGalleryCard(row) {

  // step 1. read the date
  const iso = row.cr301_eventdate;          // "2026-06-11T19:00:00Z"
  const day = iso.substring(0, 10);         // "2026-06-11"

  // step 2. make an empty card, store the day, define the click jump
  const card = document.createElement('div');
  card.className = 'event-card';
  card.setAttribute('data-date', day);
  card.onclick = function () {
      goToEventDate(card);                  // jump to the calendar
  };

  // step 3. add event name as title
  addGalleryText(card, 'h3', row.cr301_eventname);
  
  // Step 4. when the event has a flyer, show flyer, if not show the oldest image
  const thumb = document.createElement('button');
  thumb.type = 'button';
  thumb.className = 'event-thumb';
  thumb.disabled = true;// the button starts disabled
  thumb.textContent ='No photos yet';
  card.appendChild(thumb);
  // when the event has a flyer, then the button show the flyer
  if(row.cr301_flyer){
    showThumb(thumb, '/_api/cr301_eventslists(' + row.cr301_eventslistid + ')/cr301_flyer/$value?size=full', row);
  }else{
    loadFirstPhoto(row, thumb);
  }

  // step 5. the information block 1, no CSS needed, don't store returned value <p>
  addGalleryLine(card, 'Date', formatGalleryDay(day));
  addGalleryLine(card, 'Time', formatGalleryTime(iso));
  addGalleryLine(card, 'Venue', row.cr301_venuelocation || 'N/A');
  addGalleryMap(card, row.cr301_venuelocation);   // Google map
  addGalleryLine(card, 'Category', row.cr301_category || 'General');

  // step 6. the information block 2, need CSS, therefore store returned value <p>
  const description = addGalleryLine(card, 'Description', row.cr301_eventdescription || '');
  description.className = 'event-description';
  const price = addGalleryText(card, 'div', '$' + (row.cr301_eventticketcost || 0));
  price.className = 'event-price';

  // step 7. Ticket link
  const ticketLink = makeTicketLink(row.cr301_eventlink);
  if (ticketLink) card.appendChild(ticketLink);
  

  // step 8. for signed in users, add photos
  if (signedIn) {
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn';
    addBtn.textContent = 'Add photos';
    addBtn.onclick = function(event){
      event.stopPropagation();
      chooseFilesFor(row);
    };
    card.appendChild(addBtn);
  }

  // step 9. Finally return the card
  return card;
}

// helper 1 for step 4 of makeGalleryCard(row)  
// put the picture into card's picture button
function showThumb(thumb, src, row){
  thumb.textContent = '';
  const img = document.createElement('img');
  img.loading = 'lazy';// only load the picture when the card is near the screen
  img.src = src;
  img.alt ='Picture of ' + row.cr301_eventname;
  img.className = 'event-flyer';
  thumb.appendChild(img);
  thumb.disabled = false;
  thumb.title = 'See all pictures';
  thumb.onclick = function (event){
    event.stopPropagation(); // prevent it from going to card.onclick
    loadPhotos(row); 
  };
}

// helper 2 for step 4 of makeGalleryCard(row)
// when no flyer, put the oldest photo, keep the placeholder if no photo
function loadFirstPhoto(row, thumb){
  const xml = 
  '<fetch count="1">' +
    '<entity name="cr301_eventphoto">' +
      '<attribute name="cr301_eventphotoid" />' +
      '<order attribute="createdon" />' +
      '<filter type="and">' +
        '<condition attribute="cr301_event" operator="eq" value="' + xmlEscape(row.cr301_eventslistid) + '" />' +
        '<condition attribute="statecode" operator="eq" value="0" />' +
      '</filter>' +
    '</entity>' +
  '</fetch>';
  
  const settings = {
    type: 'GET',
    url: '/_api/cr301_eventphotos?fetchXml=' + encodeURIComponent(xml)
  };
  
  function onFirstPhoto(data){
    if(data.value.length > 0){
      const photoId = data.value[0].cr301_eventphotoid;
      //return the full image
      showThumb(thumb,'/_api/cr301_eventphotos(' + photoId + ')/cr301_photo/$value?size=full', row);
    }
  }

  function onFirstPhotoFailed(xhr){
    console.error('First photo could not be loaded: ', xhr.status);
  }
  safeAjax(settings,onFirstPhoto, onFirstPhotoFailed);
}

// Add <tag>text</tag> to parent
function addGalleryText(parent, tag, text) {

  const el = document.createElement(tag);
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

// Add <p><strong>Label: </strong>value</p> to parent
function addGalleryLine(parent, label, value) {
  const p = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = label + ': ';
  p.appendChild(strong);
  p.appendChild(document.createTextNode(value));
  parent.appendChild(p);
  return p;
}

// "2026-06-11T19:00:00Z" → "07:00 PM"
function formatGalleryTime(iso) {
  const hours = Number(iso.substring(11, 13));
  const minutes = iso.substring(14, 16);
  let suffix = 'AM';
  if (hours >= 12) { suffix = 'PM'; }
  let hours12 = hours % 12;
  if (hours12 === 0) { hours12 = 12; }
  return pad(hours12) + ':' + minutes + ' ' + suffix;     
}

// "2026-06-11" → "11-06-2026"
function formatGalleryDay(day) {
  return day.substring(8, 10) + '-' + day.substring(5, 7) + '-' + day.substring(0, 4);
}

// Add a Google Map of the venue to the card. No venue → no map.
function addGalleryMap(card, venue) {
  if (!venue) {
    return; // don't map the text "N/A"
  }

  const map = document.createElement('iframe');
  map.title = 'Event location map';
  // encodeURIComponent = Liquid's | url_encode: "Town Hall" → "Town%20Hall"
  map.src = 'https://maps.google.com/maps?q=' + encodeURIComponent(venue) + '&output=embed';
  map.loading = 'lazy'; // only loads when scrolled into view
  map.referrerPolicy = 'no-referrer-when-downgrade';
  map.allowFullscreen = true;
  map.className = 'event-map';                 
  card.appendChild(map);
}

// Grey out the buttons while a request is on its way 
function setGalleryBusy(isBusy) {
  applyFiltersBtn.disabled = isBusy;
  clearFiltersBtn.disabled = isBusy;
  prevPageBtn.disabled = isBusy;
  nextPageBtn.disabled = isBusy;
}

// "Page 2 of 3 (14 events)", and Previous / Next on or off 
function showGalleryPager(total, more) {
  if (typeof total !== 'number') { total = 0; }
  let totalPages = Math.ceil(total / GALLERY_PAGE_SIZE);
  if (totalPages < 1) { totalPages = 1; }

  galleryInfoEl.textContent = 'Page ' + galleryPage + ' of ' + totalPages + ' (' + total + ' events)';
  prevPageBtn.disabled = (galleryPage <= 1);
  nextPageBtn.disabled = (more !== true);
}

// Apply: no page reload , back to page 1
galleryForm.onsubmit = function (event) {
  event.preventDefault();
  galleryPage = 1;
  loadGallery();
};

// Clear: every field back to its first option, page 1
clearFiltersBtn.onclick = function () {
  galleryForm.reset();
  galleryPage = 1;
  loadGallery();
};

nextPageBtn.onclick = function () {
  galleryPage = galleryPage + 1;
  loadGallery();
};

prevPageBtn.onclick = function () {
  galleryPage = galleryPage - 1;
  loadGallery();
};

// START: fill the sort options, then load
fillSortOptions();// BEFORE loading: buildGalleryFetchXml reads f_sort
loadCategories(); // → onCategoriesLoaded → loadGallery