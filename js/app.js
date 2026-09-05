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
  // BACKEND
  // ==========================================

  /*
    IMPORTANT:
    Replace this with your Render backend URL.

    Example:
    const API_URL = "https://your-backend.onrender.com/analyze";
  */

  const API_URL = "http://127.0.0.1:8000/analyze";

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
          "430nm",
          "460nm",
          "490nm",
          "520nm",
          "550nm",
          "580nm",
          "610nm",
          "640nm",
          "670nm",
          "700nm",
          "730nm",
          "760nm",
          "790nm",
          "820nm",
          "850nm",
          "880nm",
          "910nm",
          "940nm",
          "970nm",
        ],

        datasets: [
          {
            label: "Reflectance",
            data: [
              25, 30, 35, 32, 40, 45, 42, 38, 35, 30, 45, 55, 70, 78, 82, 85,
              83, 80, 77, 74,
            ],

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

        animation: {
          duration: 400,
        },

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

      if (cropStatus) {
        cropStatus.innerText = "Image Ready";
      }

      if (prediction) {
        prediction.innerText = "Ready for Analysis";
      }

      if (analysisMessage) {
        analysisMessage.innerText =
          "Crop image loaded. Ready to begin analysis.";
      }

      if (statusIcon) {
        statusIcon.innerText = "📷";
      }
    });
  }

  // ==========================================
  // LEAFLET MAP
  // ==========================================

  const fieldMapElement = document.getElementById("fieldMap");

  let fieldMap = null;
  let droneMarker = null;
  let scanTimer = null;

  // ==========================================
  // DRONE PATH
  // ==========================================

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

  // ==========================================
  // MAP INITIALIZATION
  // ==========================================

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
      }).addTo(fieldMap).bindPopup(`
          <strong>
            ${icon} ${zone.status}
          </strong>
          <br>
          NDVI: ${zone.ndvi}
          <br>
          Resonance HyperScan AI
        `);
    });

    // ======================================
    // DRONE MARKER
    // ======================================

    droneMarker = L.marker(dronePath[0]).addTo(fieldMap);

    // ======================================
    // START SCAN
    // ======================================

    if (analyzeButton) {
      analyzeButton.addEventListener("click", startDroneScan);
    }

    // ======================================
    // FAST DRONE SCAN
    // ======================================

    function startDroneScan() {
      if (scanTimer) {
        clearInterval(scanTimer);
      }

      let position = 0;

      // Store spectral samples locally.
      const collectedSpectra = [];

      analyzeButton.disabled = true;

      analyzeButton.innerHTML = `
        <span class="btn-text">
          SCANNING FIELD...
        </span>
      `;

      if (scannerContainer) {
        scannerContainer.classList.add("scanning");
      }

      if (cropStatus) {
        cropStatus.innerText = "Scanning";
      }

      if (prediction) {
        prediction.innerText = "Collecting Data";
      }

      if (analysisMessage) {
        analysisMessage.innerText =
          "Scanning field and collecting spectral signatures...";
      }

      if (statusIcon) {
        statusIcon.innerText = "🚁";
      }

      if (scanPercentage) {
        scanPercentage.innerText = "0%";
      }

      if (progressFill) {
        progressFill.style.width = "0%";
      }

      if (scanStage) {
        scanStage.innerText = "DRONE DEPLOYED";
      }

      if (scannerStatus) {
        scannerStatus.innerText = "SCANNING";
      }

      // ====================================
      // FAST SCAN SPEED
      // 120ms per sector
      // ====================================

      scanTimer = setInterval(() => {
        // ==================================
        // FINISHED MOVING
        // ==================================

        if (position >= dronePath.length) {
          clearInterval(scanTimer);
          scanTimer = null;

          finishScan(collectedSpectra);

          return;
        }

        // ==================================
        // MOVE DRONE
        // ==================================

        const location = dronePath[position];

        if (droneMarker) {
          droneMarker.setLatLng(location);

          droneMarker.bindPopup(`
            <strong>
              🚁 HyperScan Drone
            </strong>
            <br>
            Sector:
            ${position + 1} / ${dronePath.length}
            <br>
            Spectral acquisition active
          `);
        }

        // ==================================
        // GENERATE LOCAL SPECTRAL SAMPLE
        // ==================================

        const spectrum = generateSpectrum(position);

        collectedSpectra.push(spectrum);

        // ==================================
        // UPDATE PROGRESS
        // ==================================

        const percentage = Math.round(
          ((position + 1) / dronePath.length) * 100,
        );

        if (scanPercentage) {
          scanPercentage.innerText = `${percentage}%`;
        }

        if (progressFill) {
          progressFill.style.width = `${percentage}%`;
        }

        if (scanStage) {
          scanStage.innerText = `SCANNING SECTOR ${position + 1} / ${dronePath.length}`;
        }

        if (scannerStatus) {
          scannerStatus.innerText = `SECTOR ${position + 1}`;
        }

        position++;
      }, 120);
    }

    // ==========================================
    // GENERATE SIMULATED SPECTRAL DATA
    // ==========================================

    function generateSpectrum(position) {
      const spectrum = [];

      for (let i = 0; i < 20; i++) {
        let value = 0.2 + Math.random() * 0.3;

        // Healthy vegetation pattern
        if (position % 3 === 0) {
          if (i >= 12) {
            value += 0.25;
          }
        }

        // Stressed vegetation pattern
        else if (position % 3 === 1) {
          if (i >= 5 && i < 12) {
            value += 0.15;
          }

          if (i >= 12) {
            value -= 0.05;
          }
        }

        // Disease-risk pattern
        else {
          if (i < 6) {
            value += 0.2;
          }

          if (i >= 15) {
            value -= 0.1;
          }
        }

        // Keep values between 0 and 1
        value = Math.max(0, Math.min(1, value));

        spectrum.push(Number(value.toFixed(4)));
      }

      return spectrum;
    }

    // ==========================================
    // AVERAGE ALL SPECTRAL SAMPLES
    // ==========================================

    function averageSpectra(spectra) {
      if (!spectra || spectra.length === 0) {
        return null;
      }

      const bands = spectra[0].length;

      const average = new Array(bands).fill(0);

      spectra.forEach((spectrum) => {
        for (let i = 0; i < bands; i++) {
          average[i] += spectrum[i];
        }
      });

      for (let i = 0; i < bands; i++) {
        average[i] /= spectra.length;
      }

      return average.map((value) => Number(value.toFixed(4)));
    }

    // ==========================================
    // SEND ONE DATASET TO AI
    // ==========================================

    async function sendToAI(spectrum) {
      try {
        const response = await fetch(API_URL, {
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

          if (cropStatus) {
            cropStatus.innerText = result.condition || "Unknown";
          }

          if (confidenceValue && typeof result.confidence === "number") {
            confidenceValue.innerText = `${(result.confidence * 100).toFixed(
              1,
            )}%`;
          }

          if (analysisMessage) {
            analysisMessage.innerText = "AI analysis completed successfully.";
          }

          if (prediction) {
            prediction.innerText = result.condition || "Crop Analysis";
          }

          if (statusIcon) {
            if (result.condition === "Healthy") {
              statusIcon.innerText = "✓";
            } else if (result.condition === "Stressed") {
              statusIcon.innerText = "⚠";
            } else {
              statusIcon.innerText = "!";
            }
          }
        }

        // ==================================
        // VEGETATION INDICES
        // ==================================

        if (data.indices) {
          if (ndviValue && typeof data.indices.NDVI === "number") {
            ndviValue.innerText = data.indices.NDVI.toFixed(2);
          }

          if (ndreValue && typeof data.indices.NDRE === "number") {
            ndreValue.innerText = data.indices.NDRE.toFixed(2);
          }
        }

        // ==================================
        // UPDATE SPECTRAL GRAPH
        // ==================================

        updateSpectralGraph(spectrum);

        return data;
      } catch (error) {
        console.error("AI connection error:", error);

        if (cropStatus) {
          cropStatus.innerText = "Analysis Offline";
        }

        if (prediction) {
          prediction.innerText = "AI Backend Unavailable";
        }

        if (analysisMessage) {
          analysisMessage.innerText =
            "Scan completed, but the AI backend could not be reached.";
        }

        if (statusIcon) {
          statusIcon.innerText = "!";
        }

        return null;
      }
    }

    // ==========================================
    // UPDATE SPECTRAL GRAPH
    // ==========================================

    function updateSpectralGraph(spectrum) {
      if (!spectralChart || !spectrum) {
        return;
      }

      const graphData = spectrum.map((value) => value * 100);

      spectralChart.data.labels = spectrum.map(
        (_, index) => `${400 + index * 30}nm`,
      );

      spectralChart.data.datasets[0].data = graphData;

      spectralChart.update();
    }

    // ==========================================
    // SCAN COMPLETE
    // ==========================================

    async function finishScan(collectedSpectra) {
      if (scannerContainer) {
        scannerContainer.classList.remove("scanning");
      }

      if (scanPercentage) {
        scanPercentage.innerText = "100%";
      }

      if (progressFill) {
        progressFill.style.width = "100%";
      }

      if (scanStage) {
        scanStage.innerText = "FIELD SCAN COMPLETE";
      }

      if (scannerStatus) {
        scannerStatus.innerText = "ANALYZING";
      }

      if (prediction) {
        prediction.innerText = "Processing Spectral Data";
      }

      if (cropStatus) {
        cropStatus.innerText = "AI Processing";
      }

      if (analysisMessage) {
        analysisMessage.innerText =
          "Field scan complete. Processing spectral data with AI...";
      }

      if (statusIcon) {
        statusIcon.innerText = "◌";
      }

      // ====================================
      // COMBINE ALL SCANNED DATA
      // ====================================

      const averageSpectrum = averageSpectra(collectedSpectra);

      console.log("Collected samples:", collectedSpectra.length);

      console.log("Average spectrum:", averageSpectrum);

      // ====================================
      // ONE AI REQUEST
      // ====================================

      if (averageSpectrum) {
        await sendToAI(averageSpectrum);
      }

      // ====================================
      // FINAL UI
      // ====================================

      if (scannerStatus) {
        scannerStatus.innerText = "SCAN COMPLETE";
      }

      if (analyzeButton) {
        analyzeButton.disabled = false;

        analyzeButton.innerHTML = `
          <span class="btn-text">
            START NEW DRONE SCAN
          </span>
        `;
      }

      if (droneMarker) {
        droneMarker.bindPopup(`
          <strong>
            🚁 HyperScan Drone
          </strong>
          <br>
          ✓ Scan Complete
          <br>
          ${collectedSpectra.length}
          spectral sampling points
          <br>
          AI analysis completed
        `);

        droneMarker.openPopup();
      }

      console.log("FIELD SCAN COMPLETE");
    }
  }
});
