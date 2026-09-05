import numpy as np

from sklearn.ensemble import RandomForestClassifier


class CropHealthAI:

    def __init__(self):

        self.model = RandomForestClassifier(
            n_estimators=150,
            random_state=42
        )

        self.labels = [
            "Healthy",
            "Stressed",
            "Disease Risk"
        ]

        self.train()

    # ==========================================
    # TRAIN PROTOTYPE MODEL
    # ==========================================

    def train(self):

        np.random.seed(42)

        samples = 1800
        bands = 20

        # Base spectral dataset
        X = np.random.rand(
            samples,
            bands
        )

        y = np.zeros(
            samples,
            dtype=int
        )

        # ======================================
        # HEALTHY
        # ======================================

        X[:600, 12:20] += 0.30

        y[:600] = 0

        # ======================================
        # STRESSED
        # ======================================

        X[600:1200, 5:12] += 0.20

        X[600:1200, 12:20] -= 0.15

        y[600:1200] = 1

        # ======================================
        # DISEASE RISK
        # ======================================

        X[1200:, 0:6] += 0.25

        X[1200:, 15:20] -= 0.20

        y[1200:] = 2

        # Keep values between 0 and 1

        X = np.clip(
            X,
            0,
            1
        )

        # Train Random Forest

        self.model.fit(
            X,
            y
        )

    # ==========================================
    # PREDICT CROP CONDITION
    # ==========================================

    def predict(self, spectrum):

        spectrum = np.asarray(
            spectrum,
            dtype=np.float32
        )

        # Validate input

        if spectrum.ndim != 1:
            raise ValueError(
                "Spectrum must be one-dimensional."
            )

        if len(spectrum) != 20:
            raise ValueError(
                "Expected exactly 20 spectral bands."
            )

        # Prepare model input

        spectrum = spectrum.reshape(
            1,
            -1
        )

        # Prediction

        prediction = self.model.predict(
            spectrum
        )[0]

        # Probability

        probabilities = self.model.predict_proba(
            spectrum
        )[0]

        confidence = probabilities[
            prediction
        ]

        return {
            "condition": self.labels[prediction],

            "confidence": float(
                confidence
            ),

            "probabilities": {
                label: float(probability)

                for label, probability in zip(
                    self.labels,
                    probabilities
                )
            }
        }


# ==========================================
# GLOBAL AI MODEL
# ==========================================

crop_ai = CropHealthAI()