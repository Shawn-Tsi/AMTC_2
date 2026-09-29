// Toggle edit
function showEdit(id) {

    const edit = document.getElementById("edit-" + id);
    const view = document.getElementById("view-" + id);

    if (!edit || !view) return;

    edit.style.display = "block";
    view.style.display = "none";
}


// Cancel (FORCE RESET)
function cancelEdit(id) {

    const edit = document.getElementById("edit-" + id);
    const view = document.getElementById("view-" + id);
    const btn = document.getElementById("btn-" + id);

    if (edit) edit.style.display = "none";
    if (view) view.style.display = "block";

    if (btn) {
        btn.disabled = false;
        btn.innerText = "Save";
    }
}


// Update/ Edit Event
function updateEvent(id) {

    id = id.replace(/[{}]/g, "");

    const container = document.getElementById("edit-" + id);
    const btn = document.getElementById("btn-" + id);

    if (!container || !btn) return;

    const fields = container.querySelectorAll("[data-field]");
    const payload = {};

    try {
        fields.forEach(field => {

            let key = field.dataset.field;
            let value = field.value;

            if (key === "cr301_eventname" && (!value || value.trim() === "")) {
                throw new Error("Event name is required");
            }

            if (key === "statecode") return;

            if (key === "cr301_eventticketcost") {
                value = parseFloat(value) || 0;
            }
            else if (key === "cr301_eventdate") {
                if (!value) throw new Error("Date required");

                console.log("DATE SENT:", value);

                // NO ISO conversion
                value = value;
            }
            else {
                value = value ? value.trim() : "";
            }

            payload[key] = value;
        });

        console.log("Payload:", payload);

    } catch (err) {
        alert(err.message);
        return;
    }

    btn.disabled = true;
    btn.innerText = "Saving...";

    webapi.safeAjax({
        type: "PATCH",
        url: "/_api/cr301_eventslists(" + id + ")",
        contentType: "application/json",
        timeout: 10000,

        headers: {
            "OData-Version": "4.0",
            "OData-MaxVersion": "4.0",
            "If-Match": "*"
        },

        data: JSON.stringify(payload),

        success: function (data, status, xhr) {
            console.log("SUCCESS:", xhr.status);
            alert("Updated!");
            location.reload();
        },

        error: function (xhr) {
            console.error("ERROR:", xhr.responseText);
            alert("Error updating record");

            btn.disabled = false;
            btn.innerText = "Save";
        }
    });
}

