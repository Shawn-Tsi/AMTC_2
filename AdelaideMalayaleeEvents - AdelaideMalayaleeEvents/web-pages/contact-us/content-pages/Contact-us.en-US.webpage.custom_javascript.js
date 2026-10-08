// CONTACT US PAGE
// The user fills in the visible form (#contactForm) in the page HTML.



// safeAjax helper fetches anti-fogery token that Power Page demands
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
    saveRequest.done(onSuccess);
    saveRequest.fail(onError);
   }

   // ask the token 
   const tokenRequest = shell.getTokenDeferred(); 
   // respond based on the result 
   tokenRequest.done(sendWithToken);
   tokenRequest.fail(onError);
}


















// Wait until the page HTML has loaded, otherwise getElementById() below
// could return null because the elements don't exist yet. 
document.addEventListener('DOMContentLoaded', function () {

    // GRAB ELEMENTS (find them once here, then reuse them below)
    const inquiryType = document.getElementById('inquiryType');     // "Type" dropdown
    const eventFields = document.getElementById('eventFields');     // wrapper around the 4 event inputs
    const messageGroup = document.getElementById('messageGroup');   // wrapper around the message box
    const messageField = document.getElementById('message');        // the message box itself

    const contactForm = document.getElementById('contactForm');     // the visible form
    const formStatus = document.getElementById('formStatus');       // empty div where we show feedback text


    // helper function setFieldValue, fill the value in the HTML form to the Hidden form
    // this function was used in the original code but was never defined
    function setFieldValue(fieldID, valueIn){
        // get the field in hidden form
        const field = document.getElementById(fieldID);
        
        // check if the id actually exist
        if(!field){
            throw new Error('Relevant field not found: '+ fieldID);
        }

        field.value = valueIn;

        // announce event 'change' manually in case that code in MS Power Pages needs to listen
        field.dispatchEvent(new Event('change', {bubbles: true}));
    }




    // SHOW / HIDE FIELDS
    // (which is display: none in the page CSS).
    function updateFormView() {

        if (inquiryType.value === 'add-event') {
            eventFields.classList.remove('hidden');
            messageGroup.classList.add('hidden');
            // A hidden field must not be required, or the browser would block
            // submit and ask the user to fill in a box they can't see.
            messageField.removeAttribute('required');
        } else {
            eventFields.classList.add('hidden');
            messageGroup.classList.remove('hidden');
            messageField.setAttribute('required', 'required');
        }
    }

    // Register: run updateFormView LATER, each time the dropdown changes (no brackets = don't run yet).
    inquiryType.addEventListener('change', updateFormView);
    // Run it NOW, once, so the fields match the dropdown on page load.
    updateFormView();

    // SUBMIT
    contactForm.addEventListener('submit', function (event) {
        // Stop the browser's default submit (which would reload the page)
        // so this script can handle the submission itself.
        event.preventDefault();

        // Guard clause: if any "required" field is empty (or the email is
        // invalid), show a message and stop here.
        if (!contactForm.checkValidity()) {
            formStatus.textContent = 'Please complete all required fields.';
            formStatus.style.color = 'red';
            return;
        }

        // branch handling the question form, it involves asyncronous API communication
        // the result 
        // therefore outside the try-catch 

        if(inquiryType.value == 'question'){

            // build the object containing the data
            const record={
                cr301_name : document.getElementById('name').value.trim(),
                cr301_email: document.getElementById('email').value.trim(),
                cr301_message: messageField.value.trim(),
                cr301_enquirytype : 'Question'
            };
            console.log('Enquiry to send:', record);


            formStatus.textContent = 'Question branch, not saved yet';
            formStatus.style.color = '';
            return;
        }

        // Safety net: if anything inside "try" fails, jump to "catch" below
        // try-catch handles synchronous erros
        // and show an error instead of silently doing nothing.
        try {

            if (inquiryType.value === 'add-event') {

                // The <form> that the Liquid {% entityform %} tag generated
                // inside the hidden div.
                const hiddenForm = document.querySelector('#hiddenDataverseForm form');

                if (!hiddenForm) {
                    // Raise our own error on purpose -> goes to "catch".
                    throw new Error("Hidden form not found");
                }

                // MAP FIELDS (MATCH THESE IDs FROM TABLE TO TEXT BOXES)
                // Copy each visible input into the hidden form's input.
                // The "cr301_..." ids are Dataverse column names; Power Pages
                // uses them as the ids of the hidden form's input
                
                

                // Event Name -> cr301_eventname
                setFieldValue('cr301_eventname',
                    document.getElementById('eventName').value);

                // Event Date -> cr301_eventdate
                // If a date was entered, convert it to ISO format 
                // if no date was entered, send empty string
                const eventDateInput =  document.getElementById('eventDate').value;
                let eventDateIso ='';
                if (eventDateInput) {
                    eventDateIso = new Date(eventDateInput).toISOString();
                }
                setFieldValue('cr301_eventdate', eventDateIso);

                

                // Cost -> cr301_eventticketcost
                setFieldValue('cr301_eventticketcost',
                    document.getElementById('eventCost').value);


                // Details -> cr301_eventdescription
                setFieldValue('cr301_eventdescription',
                    document.getElementById('eventDetails').value);

                // COMFIRMATION OF SUBMISSION TO REAL DATAVERSE FORM
                // Send the hidden form to the server. This only SENDS it;
                // the server's answer (saved or rejected) is not checked here,
                // so the success message below means "sent", not "saved".
                hiddenForm.submit();

                formStatus.textContent = 'Event submitted successfully!';
                formStatus.style.color = 'green';
                
                // Clear the visible form, then re-sync the show/hide state
                // (reset puts the dropdown back to "Choose").
                contactForm.reset();
                updateFormView();
            }
            
            

            
            

        } catch (err) {
            // Only runs if something in "try" failed. Lines after the failing
            // line (including reset) are skipped, so the user's input is kept.
            console.error(err);                                // details for the developer (DevTools Console)
            formStatus.textContent = 'Error - check console';  // simple message for the user
            formStatus.style.color = 'red';
        }
    });

});
