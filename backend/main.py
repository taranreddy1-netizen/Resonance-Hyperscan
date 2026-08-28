from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np

from backend.ai_model import crop_ai


app = FastAPI(
    title="Resonance HyperScan AI",
    description="AI-powered hyperspectral agriculture analysis",
    version="1.0.0"
)


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# INPUT MODEL
# --------------------------------------------------

class SpectrumInput(BaseModel):
    spectrum: list[float]


# --------------------------------------------------
# SPECTRAL INDEX
# --------------------------------------------------

def calculate_index(a, b):
    return float((b - a) / (b + a + 1e-10))


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "project": "Resonance HyperScan AI",
        "status": "online"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "ai_model": "ready"
    }


# --------------------------------------------------
# HYPERSPECTRAL ANALYSIS
# --------------------------------------------------

@app.post("/analyze")
def analyze_spectrum(data: SpectrumInput):

    spectrum = np.array(
        data.spectrum,
        dtype=np.float32
    )


    # Make sure the prototype receives
    # exactly 20 spectral bands.

    if len(spectrum) != 20:

        return {
            "error": "Expected exactly 20 spectral bands",
            "received_bands": len(spectrum)
        }


    # --------------------------------------------------
    # PROTOTYPE BAND MAPPING
    # --------------------------------------------------
    #
    # These positions are temporary.
    #
    # When the real hyperspectral camera is connected,
    # these will be replaced with its calibrated
    # wavelength bands.
    #

    red = spectrum[5]

    red_edge = spectrum[10]

    nir = spectrum[15]


    # --------------------------------------------------
    # VEGETATION INDICES
    # --------------------------------------------------

    ndvi = calculate_index(
        red,
        nir
    )


    ndre = calculate_index(
        red_edge,
        nir
    )


    # --------------------------------------------------
    # AI MODEL
    # --------------------------------------------------

    ai_result = crop_ai.predict(
        spectrum
    )


    # --------------------------------------------------
    # RESPONSE
    # --------------------------------------------------

    return {

        "analysis": ai_result,

        "indices": {

            "NDVI": ndvi,

            "NDRE": ndre

        }

    }