(function () {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const message = document.getElementById("approval-message");
    const approveBtn = document.getElementById("approve-btn");
    const rejectBtn = document.getElementById("reject-btn");

    if (!token) {
        message.textContent = "Invalid approval link: missing token.";
        approveBtn.disabled = true;
        rejectBtn.disabled = true;
        return;
    }

    async function submitApproval(button) {
        message.textContent = "Submitting your decision...";
        approveBtn.disabled = true;
        rejectBtn.disabled = true;

        // HTTP POST request will be added in the next step.
    }

    approveBtn.addEventListener("click", () => submitApproval(approveBtn));
    rejectBtn.addEventListener("click", () => submitApproval(rejectBtn));
})();