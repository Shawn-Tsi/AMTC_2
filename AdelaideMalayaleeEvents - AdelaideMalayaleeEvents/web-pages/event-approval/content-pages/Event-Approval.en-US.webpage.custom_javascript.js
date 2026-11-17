(function () {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    const message = document.getElementById("approval-message");
    const confirmBtn = document.getElementById("confirm-btn");

    if (!token) {
        message.textContent = "Invalid approval link: missing token.";
        confirmBtn.disabled = true;
        return;
    }

    confirmBtn.addEventListener("click", async function () {
        message.textContent = "Submitting your decision...";
        confirmBtn.disabled = true;

        try {
            const response = await fetch("https://971c94201f4eeee5a894af95fb2aec.cc.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/28/workflows/fb1d1921fa0447d9ad3959ff04e08196/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=UaDzU8coA5dRIrdFcH2IxDDNLfs2PoeZjINlNsrUKOo", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    token: token
                })
            });

            if (!response.ok) {
                throw new Error("Request failed: " + response.status);
            }

            message.textContent = "Your request has been received. You may close this page.";
            confirmBtn.style.display = "none";

        } catch (error) {
            message.textContent = "Submission failed. Please try again later.";
            confirmBtn.disabled = false;
            console.error(error);
        }
    });
})();