from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

import numpy as np

from ai_model import crop_ai

from hyperspectral import analyze_spectrum


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Resonance HyperScan AI",

    description=(
        "AI-powered hyperspectral "
        "crop analysis prototype"
    ),

    version="1.0.0"
)


# ==========================================
# CORS
# ==========================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=["*"],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ==========================================
# INPUT MODEL
# ==========================================

class SpectrumInput(BaseModel):

    spectrum: list[float]


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/")
def home():

    return {
        "project": "Resonance HyperScan AI",
        "status": "online"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "ai_model": "ready"
    }


# ==========================================
# ANALYZE SPECTRUM
# ==========================================

@app.post("/analyze")
def analyze_spectrum_data(
    data: SpectrumInput
):

    # Convert incoming data

    spectrum = np.asarray(
        data.spectrum,
        dtype=np.float32
    )

    # ======================================
    # VALIDATE
    # ======================================

    if len(spectrum) != 20:

        return {
            "error": (
                "Expected exactly "
                "20 spectral bands."
            )
        }

    # ======================================
    # KEEP VALUES VALID
    # ======================================

    spectrum = np.clip(
        spectrum,
        0,
        1
    )

    # ======================================
    # CALCULATE SPECTRAL INDICES
    # ======================================

    indices = analyze_spectrum(
        spectrum
    )

    # ======================================
    # AI CLASSIFICATION
    # ======================================

    ai_result = crop_ai.predict(
        spectrum
    )

    # ======================================
    # ADD SIMPLE RISK DESCRIPTION
    # ======================================

    condition = ai_result["condition"]

    if condition == "Healthy":

        risk = "Low"

        recommendation = (
            "Crop condition appears healthy. "
            "Continue regular monitoring."
        )

    elif condition == "Stressed":

        risk = "Medium"

        recommendation = (
            "Possible crop stress detected. "
            "Inspect the affected area."
        )

    else:

        risk = "High"

        recommendation = (
            "Potential abnormal crop condition "
            "detected. Further field inspection "
            "is recommended."
        )

    # ======================================
    # FINAL RESPONSE
    # ======================================

    return {

        "analysis": {

            "condition":
                ai_result["condition"],

            "confidence":
                ai_result["confidence"],

            "probabilities":
                ai_result["probabilities"],

            "risk":
                risk,

            "recommendation":
                recommendation
        },

        "indices": {

            "NDVI":
                indices["NDVI"],

            "NDRE":
                indices["NDRE"]
        },

        "spectral_data": {

            "bands":
                len(spectrum),

            "values":
                spectrum.tolist()
        }
    }