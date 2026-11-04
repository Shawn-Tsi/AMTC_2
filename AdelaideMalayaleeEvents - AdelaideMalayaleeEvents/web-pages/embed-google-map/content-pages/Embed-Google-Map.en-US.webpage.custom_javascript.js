(function () {
  function initMapDemo() {
    const input = document.getElementById("map-place");
    const button = document.getElementById("map-search");
    const mapFrame = document.getElementById("google-map-frame");

    if (!input || !button || !mapFrame) {
      return;
    }

    function updateMap() {
      const place = input.value.trim();

      if (!place) {
        return;
      }

      const mapUrl =
        "https://maps.google.com/maps?q=" +
        encodeURIComponent(place) +
        "&output=embed";

      mapFrame.src = mapUrl;
    }

    button.addEventListener("click", updateMap);

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        updateMap();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMapDemo);
  } else {
    initMapDemo();
  }
})();