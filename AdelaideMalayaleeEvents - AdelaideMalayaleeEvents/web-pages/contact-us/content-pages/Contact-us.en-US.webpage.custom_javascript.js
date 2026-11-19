// CONTACT US PAGE
// The user fills in the visible form (#contactForm) in the page HTML.



// Part 1: HELPER that does not depend on page element

// Ticketing sites organisers may link to. Any other site is refused.
// KEEP THIS LIST THE SAME in Event Highlights and Admin Dashboard.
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
function safeTicketUrl(url){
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
// safeAjax helper fetches anti-fogery token that Power Page demands
// then calls $. ajax, which is from jQuery sending WebAPI requests
function safeAjax(options, onSuccess, onError){
   // options: an object contains later request settings
   // object settings in saveRecord()
   // $.ajax(options) reads these settings to build the request.

   // onSuccess: a function runs when the save works
   // onError: when failed
    
   // when token arrive, this function runs
   function sendWithToken(token){
    try{// try-catch: .$ failed to load
    // write token into request
    // options.headers created a new property "headers" in options
    // {} create an empty object under that field
    options.headers ={};
    
    // in the empty object, create a property "__RequestVerificationToken'
    // assign with the token fetched
    options.headers['__RequestVerificationToken'] = token;
    
    //build request by the settings, and $.ajax send it straight away. 
    const saveRequest = $.ajax(options);
    // saved by the server? yes: call onSuccess(), no: display the message
    saveRequest.done(onSuccess);// 
    saveRequest.fail(onError);//
    }catch(err){// when $.ajax(options) crash
        console.error('$.ajax() failed to load',err);
        onError(err);// err.status is "undefined"
    }
   
}

   // ask the token 
   const tokenRequest = shell.getTokenDeferred(); 
   // token returned? yes: create the API with it, no: display error 
   tokenRequest.done(sendWithToken);//.done(): jQuery function, register the function
   tokenRequest.fail(onError);
}



// Part 2: after the page has loaded
// Wait until the page HTML has loaded, otherwise getElementById() below
// could return null because the elements don't exist yet. 
document.addEventListener('DOMContentLoaded', function () {

    // 2-1: GRAB ELEMENTS (find them once here, then reuse them below)
    const inquiryType = document.getElementById('inquiryType');     // "Type" dropdown
    const eventFields = document.getElementById('eventFields');     // wrapper around the 4 event inputs
    const eventNameField = document.getElementById('eventName'); 
    const messageGroup = document.getElementById('messageGroup');   // wrapper around the message box
    const messageField = document.getElementById('user_message');        // the message box itself

    const contactForm = document.getElementById('contactForm');     // the visible form
    const formStatus = document.getElementById('formStatus');       // empty div where we show feedback text
    const submitBtn = document.getElementById('submit_btn'); // grab the submission button to disable/enable it
    
    const nameField = document.getElementById('name');
    const emailField = document.getElementById('email');
    
    // when the page loads, Liquid has already filled in the profile's name and email
    // (the box is empty if the profile has none)
    let profileHasName = false;
    if (nameField.value.trim() !== '') {
        profileHasName = true;
    }
    let profileHasEmail = false;
    if (emailField.value.trim() !== '') {
        profileHasEmail = true;
    }

    if(!inquiryType || !eventFields || !eventNameField || !messageGroup || !messageField || !contactForm || !formStatus || !submitBtn){
        // notify developer on the console
        console.error('contact us page: wrong id(s)');
        return;
    }

    // =============2-2 HELPERs==================
    // helper 1: update form view
    // SHOW / HIDE FIELDS
    // (which is display: none in the page CSS).
    function updateFormView() {

        if (inquiryType.value === 'add-event') {
            // add-event branch
            eventFields.classList.remove('hidden');
            messageGroup.classList.add('hidden');
            // A hidden field must not be required, or the browser would block
            // submit and ask the user to fill in a box they can't see.
            messageField.removeAttribute('required');
            eventNameField.setAttribute('required','required');
            updateLockedBoxes();
        } else {
            // question branch
            eventFields.classList.add('hidden');
            messageGroup.classList.remove('hidden');
            messageField.setAttribute('required', 'required');
            eventNameField.removeAttribute('required');
            updateLockedBoxes();
        }
    }
    // helper 1-b: lock the boxes that were prefilled by Liquid
    function updateLockedBoxes(){
        // signed-in: True, signed-out: False
        emailField.readOnly = profileHasEmail;

        // "signed-in AND profile has name": true, 
        // "signed-out OR profile doesn't have name": false
        if(profileHasName){
            nameField.readOnly = true;
            nameField.placeholder = '';
            return; // "signed-in AND profile has name" finished here
        }

        // add-event branch, profile has NO name"
        if(inquiryType.value ==='add-event'){
            nameField.readOnly = true;// lock the field
            nameField.placeholder = '(no name in your profile)';
        }else{
            //question branch, name can be edited
            nameField.readOnly = false;
            nameField.placeholder = '';
        }

    }
    //helper 2: style helper for error message in formStatus
    function showError(text){
        formStatus.textContent = text;
        formStatus.style.color = 'red';
    }



    // helper 3 
    // save and send through API to Dataverse table
    // url_in: /_api/ + entity set name
    // record: {logical column name: value,}
    function saveRecord(url_in,record,success_txt){
        // when the save was successful
        // onSuccess() in safeAjax definition
        function onSaved(){
            formStatus.textContent = success_txt;
            formStatus.style.color = 'green';
            // when succeeded, clear(reset) the form text
            contactForm.reset();
            updateFormView();
            submitBtn.disabled = false;
        }
        // when the save failed
        // onError() in safeAjax definition
        function onFailed(xhr){
            // xhr: object holding status code and responseText from server
            console.error('Save failed: ', xhr.status, xhr.responseText);
            // display to the user
            if(xhr.status === 400){
                // 400: the server refuses the value, too long, wrong type
                // maxlength only limits typing, input such as "'a'.repeat(3000);" will reach the server
                showError('Some inputs were not accepted. Please check each field and try again.');
            }else if(xhr.status === 401 || xhr.status === 403){
                // no permission token, not signed in, including console trick
                if(inquiryType.value === 'add-event'){
                    showError('Please sign in to add an event.');
                }else{
                    showError('Sorry, communication failed, please refresh the page and try again');
                }
            } else if(!xhr.status){
                // 0 or undefined: offline, or code crash before sending
                showError('We could not reach the server. Please check your connection and try again.');
            }else{
                // 500: server problem
                showError('Sorry, the server had a problem. Please try again later.');
            }

            // recover the submission button 
            submitBtn.disabled = false;
        }
        // What to send and where to send
        // settings: the "option" defined in the helper
        const settings = {
            type: 'POST',
            url: url_in,
            contentType:'application/json',
            data:JSON.stringify(record)
        };
        // display sending status
        formStatus.textContent = 'Sending...';
        formStatus.style.color='';
        // before save grey out the submit button
        submitBtn.disabled = true;
        try{
            safeAjax(settings, onSaved,onFailed);
        }catch(err){
            // in case that safeAjax() crashes(.done .fail() failed to load)
            // the sending status can be cancelled
            formStatus.textContent = 'Sorry, your message cannot be sent';
            submitBtn.disabled = false;
        }
    }

    // helper 4: detect the first required field that is empty or invalid
    function findFirstInvalid(form){
        // check the fields
        const fields = form.querySelectorAll('input, select, textarea');
        for(let i = 0; i< fields.length; i++){
            if(!fields[i].checkValidity()){
                return fields[i];
            }
        }
        // every field is OK
        return null;
    }

    // helper 5: paired with helper 4, takes in the problematic field, and display a tailored message
    function messageFor(field){
        // check 1: Is the field an invalid email address?
        if(field.type === 'email' && field.value.trim()!==''){
            return 'Email address invalid, valid format: name@example.com';
        }
        
        // get the label with "for" attribute containing this field's id
        const label = document.querySelector('label[for="' + field.id + '"]');
        let name = field.id;
        // check 2: the label exists, overwrite the "name", if not, "name" stays field.id
        if(label){
            name = label.textContent.trim();
        }
        // check 3: Is the field an unselected option?
        if(field.tagName === 'SELECT'){
            return 'Please select a ' + name +'.';
        }
        // finally, display the message for field that isn't a drop down menu.
        return 'Please fill in '+ name +'.';
    }
    
    // helper 6: standardise the month and day number into two char string
    function pad2(n){
        if (n < 10){
            return '0' + n;
        }
        return '' + n;
    }

    // helper 7: paired with helper 6, read time from the computer, convert into "YYYY-MM-DDTHH:MM"
    function nowAsLocalText(){
        const now = new Date();
        return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) + 'T' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    }

    // helper 8: Check the type and the size of the flyer files
    function flyerCheck(file){
        if(file.type !== 'image/jpeg' && file.type !== 'image/png'){
            return 'The flyer must be a JPG or PNG image.';
        }
        if(file.size > 5 * 1024 * 1024){
            return 'The flyer must be 5 MB or smaller.';
        }
        return '';
    }


    //====================END of the Helper Section=====================

    // =================2-3: the code which does the actual work=================
    // Register: run updateFormView LATER, each time the dropdown changes (no brackets = don't run yet).
    inquiryType.addEventListener('change', updateFormView);
    // Run it NOW, once, so the fields match the dropdown on page load.
    updateFormView();

    // ----------------FORM SUBMISSION MANAGEMENT----------------------
    contactForm.addEventListener('submit', function (event) {
        // Stop the browser's default submit (which would reload the page)
        // so this script can handle the submission itself.
        // "event" : an object created and passed by browser
        // it contains its type, which element it targets, and methods. 
        event.preventDefault();

        // find the first wrong field, display the message containing the exact field name
        const badField = findFirstInvalid(contactForm);
        if (badField) {
            showError(messageFor(badField));
            // put the cursor there
            badField.focus();
            return;
        }

        // --------------QUESTION BRANCH----------------------------
        if(inquiryType.value === 'question'){

            // check whether the compulsory fields contain only  white space
            const visitor_name = document.getElementById('name').value.trim();
            const messg = messageField.value.trim();
            // Email needs no separate variable here: type="email" strips
            // leading/trailing whitespace, required rejects an empty value,
            // and the value is read once, inline, in the record below.

            if(!visitor_name){
                showError('Please enter your name to submit the inquiry.');
                return;
            }

            if(!messg){
                showError('Please enter your message.');
                return;
            }

           
            // build the object containing the data
            const record={
                cr301_name : visitor_name,
                cr301_email: document.getElementById('email').value.trim(), 
                cr301_message: messg,
                cr301_enquirytype : 'Question'
            };
            console.log('Enquiry to send:', record);

            saveRecord('/_api/cr301_enquiries', record, 'Thank you! Your question has been sent.');

            return;
        }

        // -------------ADD EVENT BRANCH----------------
        if(inquiryType.value ==='add-event'){
            
            // compulsory field. trim first
            const event_name = eventNameField.value.trim();
            // in checkValidity(), white space is considered content
            if(!event_name){
                showError('Please enter the event name.');
                return;
            }
            const record = {
                cr301_eventname: event_name
            } 

            // optional fields, if being filled, add into record later
            // with proper forms
            // read
            const dateValue = document.getElementById('eventDate').value.trim();
            const costValue = document.getElementById('eventCost').value.trim();
            const detailsValue = document.getElementById('eventDetails').value.trim();
            const venueValue = document.getElementById('eventVenue').value.trim();
            const ticketLinkValue = document.getElementById('eventTicketLink').value.trim();
            const flyerInput = document.getElementById('eventFlyer');

            // Event date is required
            if(!dateValue){
                showError('Please choose the event date and time.');
                document.getElementById('eventDate').focus();
                return;
            }

            // standardised dates are "YYYY-MM-DDTHH:MM" string, compare the text directly
            if(dateValue<nowAsLocalText()){
                // can't choose the time in the past
                showError('The event date is in the past. Please choose a future date.');
                document.getElementById('eventDate').focus();
                return;
            }

            // add ':00Z' so WebAPI can accept
            record.cr301_eventdate = dateValue + ':00Z';

            if(venueValue) {
                // add venue into record
                record.cr301_venuelocation = venueValue;
            }

            if(costValue){
                // convert into number
                const cost = Number(costValue);

                 // Number.isFinite is false for NaN (from "abc") and for Infinity
                if(!Number.isFinite(cost) || cost < 0 || cost > 1000){
                    showError('Please enter the cost as a number from 0 to 1000. Use 0 for a free event.');
                    document.getElementById('eventCost').focus();
                    return;
                }

                // add into record
                record.cr301_eventticketcost = cost;
            }

            if(detailsValue){
                record.cr301_eventdescription = detailsValue;
            }

            // ticket link: optional, but must be an https:// link to a known ticketing site
            if(ticketLinkValue){
                const safeLink = safeTicketUrl(ticketLinkValue);
                if(!safeLink){
                    showError('The ticket link must start with https:// and be on one of these sites: ' + TICKET_SITES.join(', ') + '.');
                    document.getElementById('eventTicketLink').focus();
                    return;
                }
                record.cr301_eventlink = safeLink;
            }

            // flyer image: optional
            // if no flyer, all information has been gathered
            if(flyerInput.files.length === 0){
                console.log('Event to send: ', record);
                saveRecord('/_api/cr301_eventslists',record, 'Thank you! The event has been submitted');
                return;
            }
            
            // flyer exist
            // flyerInput.files[0]: the chosen file
            const flyerFile = flyerInput.files[0];
            const problem = flyerCheck(flyerFile);
            // if any problems
            if(problem !== ''){
                showError(problem);
                flyerInput.focus();
                return;
            }

            const reader = new FileReader();
            // register the functions when the reading finished
            reader.onload = function(){
                const dataUrl = reader.result;
                // example of the result of reader.readAsDataURL(file) 
                // data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...
                record.cr301_flyer = dataUrl.substring(dataUrl.indexOf(',')+1);
                console.log('Event to send, with flyer: ', record.cr301_eventname);
                saveRecord('/_api/cr301_eventslists', record, 'Thank you! The event has been submitted!');
            };
            reader.onerror = function(){
                showError('Sorry, the flyer could not be read. Please choose it again.');
            };
            
            reader.readAsDataURL(flyerFile);
            return;
        }

        
    });

});


// This part is for validating venue location when adding event.
document.addEventListener('DOMContentLoaded', function () {
    const mapButton = document.getElementById('map-search');
    const venueInput = document.getElementById('eventVenue');
    const mapFrame = document.getElementById('google-map-frame');

    if (!mapButton || !venueInput || !mapFrame) {
        console.error('Google Map: element not found');
        return;
    }

    mapButton.addEventListener('click', function (event) {
        event.preventDefault();

        const place = venueInput.value.trim();

        if (!place) {
            alert('Please enter an event venue first.');
            venueInput.focus();
            return;
        }

        const mapUrl = 'https://maps.google.com/maps?q='+encodeURIComponent(place) +'&output=embed';
        mapFrame.src = mapUrl;
    });
});


