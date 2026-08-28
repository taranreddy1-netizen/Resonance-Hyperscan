document.addEventListener("DOMContentLoaded", () => {
  // ==========================================
  // ELEMENTS
  // ==========================================

  const analyzeButton = document.getElementById("analyzeButton");

  const uploadButton = document.getElementById("uploadButton");

  const plantImage = document.getElementById("plantImage");

  const ndviValue = document.getElementById("ndviValue");

  const ndreValue = document.getElementById("ndreValue");

  const confidenceValue = document.getElementById("confidence");

  const cropStatus = document.getElementById("cropStatus");

  const prediction = document.getElementById("prediction");

  const analysisMessage = document.getElementById("analysisMessage");

  const statusIcon = document.getElementById("statusIcon");

  const scannerContainer = document.querySelector(".scanner-container");

  const scanPercentage = document.getElementById("scanPercentage");

  const progressFill = document.getElementById("progressFill");

  const scanStage = document.getElementById("scanStage");

  const scannerStatus = document.getElementById("scannerStatus");

  // ==========================================
  // SPECTRAL CHART
  // ==========================================

  const chartCanvas = document.getElementById("spectralChart");

  let spectralChart = null;

  if (chartCanvas && typeof Chart !== "undefined") {
    spectralChart = new Chart(chartCanvas.getContext("2d"), {
      type: "line",

      data: {
        labels: [
          "400nm",
          "500nm",
          "600nm",
          "700nm",
          "800nm",
          "900nm",
          "1000nm",
        ],

        datasets: [
          {
            label: "Reflectance",

            data: [5, 8, 12, 10, 40, 45, 42],

            borderColor: "#16834b",

            backgroundColor: "rgba(22,131,75,.10)",

            borderWidth: 2,

            tension: 0.4,

            fill: true,
          },
        ],
      },

      options: {
        responsive: true,

        maintainAspectRatio: false,

        plugins: {
          legend: {
            display: false,
          },
        },

        scales: {
          y: {
            beginAtZero: true,
            max: 100,
          },
        },
      },
    });
  }

  // ==========================================
  // IMAGE UPLOAD
  // ==========================================

  if (uploadButton && plantImage) {
    uploadButton.addEventListener("click", () => {
      plantImage.click();
    });

    plantImage.addEventListener("change", (event) => {
      const file = event.target.files[0];

      if (!file) {
        return;
      }

      if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");

        return;
      }

      const imageURL = URL.createObjectURL(file);

      const plantVisual = document.querySelector(".plant-visual");

      if (plantVisual) {
        plantVisual.innerHTML = "";

        const image = document.createElement("img");

        image.src = imageURL;

        image.alt = "Uploaded crop";

        image.style.maxWidth = "85%";

        image.style.maxHeight = "85%";

        image.style.objectFit = "contain";

        image.style.borderRadius = "12px";

        plantVisual.appendChild(image);
      }

      cropStatus.innerText = "Image Ready";

      prediction.innerText = "Ready for Analysis";

      analysisMessage.innerText = "Crop image loaded. Ready to begin analysis.";

      statusIcon.innerText = "📷";
    });
  }

  // ==========================================
  // LEAFLET MAP
  // ==========================================

  const fieldMapElement = document.getElementById("fieldMap");

  let fieldMap = null;

  let droneMarker = null;

  let scanTimer = null;

  const dronePath = [
    [20.5922, 78.961],
    [20.5922, 78.962],
    [20.5922, 78.963],
    [20.5922, 78.964],

    [20.593, 78.964],
    [20.593, 78.963],
    [20.593, 78.962],
    [20.593, 78.961],

    [20.594, 78.961],
    [20.594, 78.962],
    [20.594, 78.963],
    [20.594, 78.964],

    [20.595, 78.964],
    [20.595, 78.963],
    [20.595, 78.962],
    [20.595, 78.961],
  ];

  if (fieldMapElement && typeof L !== "undefined") {
    fieldMap = L.map("fieldMap").setView([20.5937, 78.9625], 16);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(fieldMap);

    // ======================================
    // FIELD BOUNDARY
    // ======================================

    const fieldBounds = [
      [20.5918, 78.9605],
      [20.5955, 78.9605],
      [20.5955, 78.965],
      [20.5918, 78.965],
    ];

    L.polygon(fieldBounds, {
      color: "#16834b",
      weight: 2,
      fillOpacity: 0.06,
    }).addTo(fieldMap);

    // ======================================
    // CROP ZONES
    // ======================================

    const cropZones = [
      {
        lat: 20.5945,
        lng: 78.9618,
        status: "Healthy",
        ndvi: 0.82,
      },

      {
        lat: 20.594,
        lng: 78.963,
        status: "Healthy",
        ndvi: 0.79,
      },

      {
        lat: 20.5933,
        lng: 78.962,
        status: "Stressed",
        ndvi: 0.54,
      },

      {
        lat: 20.5926,
        lng: 78.9634,
        status: "Disease Risk",
        ndvi: 0.31,
      },

      {
        lat: 20.5948,
        lng: 78.9641,
        status: "Healthy",
        ndvi: 0.86,
      },

      {
        lat: 20.5923,
        lng: 78.9612,
        status: "Stressed",
        ndvi: 0.49,
      },
    ];

    cropZones.forEach((zone) => {
      let fillColor = "#22a861";

      let icon = "🟢";

      if (zone.status === "Stressed") {
        fillColor = "#e5a820";

        icon = "🟡";
      }

      if (zone.status === "Disease Risk") {
        fillColor = "#dc4c47";

        icon = "🔴";
      }

      L.circleMarker([zone.lat, zone.lng], {
        radius: 12,

        fillColor,

        color: "#ffffff",

        weight: 2,

        fillOpacity: 0.85,
      })
        .addTo(fieldMap)

        .bindPopup(
          `
                    <strong>
                        ${icon} ${zone.status}
                    </strong>

                    <br>

                    NDVI:
                    ${zone.ndvi}

                    <br>

                    Resonance HyperScan AI
                    `,
        );
    });

    // ======================================
    // DRONE
    // ======================================

    droneMarker = L.marker(dronePath[0]).addTo(fieldMap);

    // ======================================
    // START SCAN
    // ======================================

    analyzeButton.addEventListener("click", startDroneScan);

    function startDroneScan() {
      if (scanTimer) {
        clearInterval(scanTimer);
      }

      let position = 0;

      analyzeButton.disabled = true;

      analyzeButton.innerHTML = `
                <span class="btn-text">
                    DRONE SCANNING...
                </span>
                `;

      scannerContainer.classList.add("scanning");

      cropStatus.innerText = "Scanning";

      prediction.innerText = "Analyzing Field";

      analysisMessage.innerText =
        "Hyperspectral drone is collecting spectral signatures from the field.";

      statusIcon.innerText = "🚁";

      scanPercentage.innerText = "0%";

      progressFill.style.width = "0%";

      scanStage.innerText = "DRONE DEPLOYED";

      scannerStatus.innerText = "SCANNING";

      scanTimer = setInterval(() => {
        if (position >= dronePath.length) {
          clearInterval(scanTimer);

          scanTimer = null;

          finishScan();

          return;
        }

        const location = dronePath[position];

        droneMarker.setLatLng(location);

        const percentage = Math.round((position / dronePath.length) * 100);

        scanPercentage.innerText = `${percentage}%`;

        progressFill.style.width = `${percentage}%`;

        scanStage.innerText = `SCANNING SECTOR ${position + 1} / ${dronePath.length}`;

        scannerStatus.innerText = `SECTOR ${position + 1}`;

        droneMarker.bindPopup(
          `
                            <strong>
                                🚁 HyperScan Drone
                            </strong>

                            <br>

                            Sector:
                            ${position + 1}
                            /
                            ${dronePath.length}

                            <br>

                            Spectral acquisition active
                            `,
        );

        droneMarker.openPopup();

        // Generate simulated
        // hyperspectral data

        const spectrum = generateSpectrum(position);

        // Send to AI

        sendToAI(spectrum);

        position++;
      }, 700);
    }

    // ======================================
    // GENERATE SPECTRAL DATA
    // ======================================

    function generateSpectrum(position) {
      const spectrum = [];

      for (let i = 0; i < 20; i++) {
        let value = 0.25 + Math.random() * 0.55;

        // Simulate different
        // vegetation conditions

        if (position % 5 === 3) {
          value *= 0.65;
        }

        spectrum.push(Number(value.toFixed(4)));
      }

      return spectrum;
    }

    // ======================================
    // SEND DATA TO AI BACKEND
    // ======================================

    async function sendToAI(spectrum) {
      try {
        const response = await fetch("http://127.0.0.1:8000/analyze", {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            spectrum: spectrum,
          }),
        });

        if (!response.ok) {
          throw new Error(`Backend returned ${response.status}`);
        }

        const data = await response.json();

        console.log("HYPERSCAN AI RESULT:", data);

        // ==================================
        // AI ANALYSIS
        // ==================================

        if (data.analysis) {
          const result = data.analysis;

          // Crop condition

          cropStatus.innerText = result.condition || "Unknown";

          // AI confidence

          if (typeof result.confidence === "number") {
            confidenceValue.innerText = `${(result.confidence * 100).toFixed(
              1,
            )}%`;
          }

          // ==================================
          // RISK
          // ==================================

          let riskText = result.risk || "Unknown";

          // ==================================
          // RECOMMENDATION
          // ==================================

          let recommendation =
            result.recommendation || "No recommendation available.";

          analysisMessage.innerText = `${riskText} Risk — ${recommendation}`;

          prediction.innerText = result.condition || "Crop Analysis";

          // Change status icon

          if (result.condition === "Healthy") {
            statusIcon.innerText = "✓";
          } else if (result.condition === "Stressed") {
            statusIcon.innerText = "⚠";
          } else {
            statusIcon.innerText = "!";
          }
        }

        // ==================================
        // VEGETATION INDICES
        // ==================================

        if (data.indices) {
          if (typeof data.indices.NDVI === "number") {
            ndviValue.innerText = data.indices.NDVI.toFixed(2);
          }

          if (typeof data.indices.NDRE === "number") {
            ndreValue.innerText = data.indices.NDRE.toFixed(2);
          }
        }

        // ==================================
        // UPDATE SPECTRAL GRAPH
        // ==================================

        if (spectralChart) {
          const graphData = spectrum.map((value) => value * 100);

          spectralChart.data.labels = spectrum.map(
            (_, index) => `${400 + index * 30}nm`,
          );

          spectralChart.data.datasets[0].data = graphData;

          spectralChart.update();
        }
      } catch (error) {
        console.error("AI connection error:", error);
      }
    }

    // ======================================
    // SCAN COMPLETE
    // ======================================

    function finishScan() {
      scannerContainer.classList.remove("scanning");

      analyzeButton.disabled = false;

      analyzeButton.innerHTML = `
                <span class="btn-text">
                    START NEW DRONE SCAN
                </span>
                `;

      scanPercentage.innerText = "100%";

      progressFill.style.width = "100%";

      scanStage.innerText = "FIELD SCAN COMPLETE";

      scannerStatus.innerText = "SCAN COMPLETE";

      cropStatus.innerText = "Analysis Complete";

      prediction.innerText = "Field Analysis Complete";

      analysisMessage.innerText =
        "The hyperspectral drone completed the field sweep and AI analysis.";

      statusIcon.innerText = "✓";

      droneMarker.bindPopup(
        `
                <strong>
                    🚁 HyperScan Drone
                </strong>

                <br>

                ✓ Scan Complete

                <br>

                ${dronePath.length}
                spectral sampling points
                `,
      );

      droneMarker.openPopup();
    }
  }
});
