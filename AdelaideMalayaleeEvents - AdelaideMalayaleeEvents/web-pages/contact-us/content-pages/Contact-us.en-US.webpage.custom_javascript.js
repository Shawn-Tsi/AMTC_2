// CONTACT US PAGE
// The user fills in the visible form (#contactForm) in the page HTML.



// Part 1: safeAjax helper fetches anti-fogery token that Power Page demands
// then calls $. ajax, which is from jQuery sending WebAPI requests
function safeAjax(options, onSuccess, onError){
   // options: an object contains later request settings
   // $.ajax(options) reads these settings to build the request.

   // onSuccess: a function runs when the save works
   // onError: when failed
    
   // when token arrive, this function runs
   function sendWithToken(token){
    
    // write token into request
    // options.headers created a new property "headers" in options
    // {} create an empty object under that field
    options.headers ={};
    
    // in the empty object, create a property "__RequestVerificationToken'
    // assign with the token fetched
    options.headers['__RequestVerificationToken'] = token;
    
    //build request by the settings 
    const saveRequest = $.ajax(options);
    saveRequest.done(onSuccess);// jQuery function
    saveRequest.fail(onError);// jQuery function
   }

   // ask the token 
   const tokenRequest = shell.getTokenDeferred(); 
   // respond based on the result 
   tokenRequest.done(sendWithToken);
   tokenRequest.fail(onError);
}



// Part 2: 
// Wait until the page HTML has loaded, otherwise getElementById() below
// could return null because the elements don't exist yet. 
document.addEventListener('DOMContentLoaded', function () {

    // GRAB ELEMENTS (find them once here, then reuse them below)
    const inquiryType = document.getElementById('inquiryType');     // "Type" dropdown
    const eventFields = document.getElementById('eventFields');     // wrapper around the 4 event inputs
    const eventNameField = document.getElementById('eventName'); 
    const messageGroup = document.getElementById('messageGroup');   // wrapper around the message box
    const messageField = document.getElementById('user_message');        // the message box itself

    const contactForm = document.getElementById('contactForm');     // the visible form
    const formStatus = document.getElementById('formStatus');       // empty div where we show feedback text





    // SHOW / HIDE FIELDS
    // (which is display: none in the page CSS).
    function updateFormView() {

        if (inquiryType.value === 'add-event') {
            eventFields.classList.remove('hidden');
            messageGroup.classList.add('hidden');
            // A hidden field must not be required, or the browser would block
            // submit and ask the user to fill in a box they can't see.
            messageField.removeAttribute('required');
            eventNameField.setAttribute('required','required');
        } else {
            eventFields.classList.add('hidden');
            messageGroup.classList.remove('hidden');
            messageField.setAttribute('required', 'required');
            eventNameField.removeAttribute('required');
        }
    }

    // Register: run updateFormView LATER, each time the dropdown changes (no brackets = don't run yet).
    inquiryType.addEventListener('change', updateFormView);
    // Run it NOW, once, so the fields match the dropdown on page load.
    updateFormView();

    // Helper function that save and send through API
    // to Dataverse table
    // all branches can call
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
        }

        // when the save failed
        // onError() in safeAjax definition
        function onFailed(xhr){
            // xhr: object holding status code and responseText from server
            console.error('Save failed: ', xhr.status, xhr.responseText);
            // display to the user
            formStatus.textContent = 'Sorry, communication failed';
            // don't clear and reset the form
            formStatus.style.color = 'red';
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

        // start the save
        safeAjax(settings, onSaved,onFailed);

    }

    // ----------------FORM SUBMISSION MANAGEMENT----------------------
    contactForm.addEventListener('submit', function (event) {
        // Stop the browser's default submit (which would reload the page)
        // so this script can handle the submission itself.
        // "event" : an object created and passed by browser
        // it contains its type, which element it targets, and methods. 
        event.preventDefault();

        // Guard clause: if any "required" field is empty (or the email is
        // invalid), show a message and stop here.
        if (!contactForm.checkValidity()) {
            formStatus.textContent = 'Please complete all required fields.';
            formStatus.style.color = 'red';
            return;
        }

        // --------------QUESTION BRANCH----------------------------
        if(inquiryType.value === 'question'){

            // build the object containing the data
            const record={
                cr301_name : document.getElementById('name').value.trim(),
                cr301_email: document.getElementById('email').value.trim(),
                cr301_message: messageField.value.trim(),
                cr301_enquirytype : 'Question'
            };
            console.log('Enquiry to send:', record);

            saveRecord('/_api/cr301_enquiries', record, 'Thank you! Your question has been sent.');

            return;
        }

        // -------------ADD EVENT BRANCH----------------
        if(inquiryType.value ==='add-event'){
            
            // compulsory field
            const record = {
                cr301_eventname: eventNameField.value.trim()
            } 

            // optional fields, if being filled, add into record later
            // with proper forms
            // read
            const dateValue = document.getElementById('eventDate').value.trim();
            const costValue = document.getElementById('eventCost').value.trim();
            const detailsValue = document.getElementById('eventDetails').value.trim();

            // convert and add into record if exist
            if(dateValue){
                // add second and Z so that web API can accept
                record.cr301_eventdate = dateValue + ':00Z';
            }

            if(costValue){
                // convert into number
                const cost = Number(costValue);

                // safety check
                if(Number.isNaN(cost)){
                    formStatus.textContent = 'Please enter the cost as number.'
                    formStatus.style.color = 'red';
                    return;
                }

                // add into record
                record.cr301_eventticketcost = cost;
            }

            if(detailsValue){
                record.cr301_eventdescription = detailsValue;
            }
            console.log('Event to send: ', record);
            // save and send
            saveRecord('/_api/cr301_eventslists',record, 'Thank you! The event has been submitted');
            return;
        }

        
    });

});
