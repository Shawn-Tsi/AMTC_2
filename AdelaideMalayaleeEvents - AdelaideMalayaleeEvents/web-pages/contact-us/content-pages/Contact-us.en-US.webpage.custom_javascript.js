document.addEventListener('DOMContentLoaded', function () {

    const inquiryType = document.getElementById('inquiryType');
    const eventFields = document.getElementById('eventFields');
    const messageGroup = document.getElementById('messageGroup');
    const messageField = document.getElementById('message');

    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');

    function updateFormView() {

        if (inquiryType.value === 'add-event') {
            eventFields.classList.remove('hidden');
            messageGroup.classList.add('hidden');
            messageField.removeAttribute('required');
        } else {
            eventFields.classList.add('hidden');
            messageGroup.classList.remove('hidden');
            messageField.setAttribute('required', 'required');
        }
    }

    inquiryType.addEventListener('change', updateFormView);
    updateFormView();

    // SUBMIT
    contactForm.addEventListener('submit', function (event) {
        event.preventDefault();

        if (!contactForm.checkValidity()) {
            formStatus.textContent = 'Please complete all required fields.';
            formStatus.style.color = 'red';
            return;
        }

        try {

            if (inquiryType.value === 'add-event') {

                const hiddenForm = document.querySelector('#hiddenDataverseForm form');

                if (!hiddenForm) {
                    throw new Error("Hidden form not found");
                }

                // MAP FIELDS (MATCH THESE IDs FROM TABLE TO TEXT BOXES)

                setFieldValue('cr301_eventname',
                    document.getElementById('eventName').value);

                setFieldValue('cr301_eventdate',document.getElementById('eventDate').value
                        ? new Date(document.getElementById('eventDate').value).toISOString()
                        : ""
                );

                setFieldValue('cr301_eventticketcost', 
                    document.getElementById('eventCost').value);


                document.getElementById('cr301_eventdescription').value =
                    document.getElementById('eventDetails').value;

                // COMFIRMATION OF SUBMISSION TO REAL DATAVERSE FORM
                hiddenForm.submit();

                formStatus.textContent = 'Event submitted successfully!';
                formStatus.style.color = 'green';
            }

            contactForm.reset();
            updateFormView();

        } catch (err) {
            console.error(err);
            formStatus.textContent = 'Error - check console';
            formStatus.style.color = 'red';
        }
    });

});
