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

        X = np.random.rand(
            samples,
            bands
        )

        y = np.zeros(
            samples,
            dtype=int
        )


        # --------------------------------------
        # HEALTHY CROPS
        # --------------------------------------

        X[:600, 12:20] += 0.30

        y[:600] = 0


        # --------------------------------------
        # STRESSED CROPS
        # --------------------------------------

        X[600:1200, 5:12] += 0.20

        X[600:1200, 12:20] -= 0.15

        y[600:1200] = 1


        # --------------------------------------
        # DISEASE-RISK CROPS
        # --------------------------------------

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

    def predict(
        self,
        spectrum
    ):

        spectrum = np.asarray(
            spectrum,
            dtype=np.float32
        )


        # Make sure the model receives
        # exactly 20 bands.

        if spectrum.size != 20:

            raise ValueError(
                "Expected 20 spectral bands"
            )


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


        confidence = float(
            probabilities[prediction]
        )


        condition = self.labels[
            prediction
        ]


        # ======================================
        # ADD AGRICULTURE RECOMMENDATION
        # ======================================

        if condition == "Healthy":

            recommendation = (
                "Crop appears healthy. "
                "Continue regular monitoring."
            )

            risk = "Low"


        elif condition == "Stressed":

            recommendation = (
                "Possible crop stress detected. "
                "Check irrigation, soil moisture "
                "and nutrient availability."
            )

            risk = "Medium"


        else:

            recommendation = (
                "Possible disease or severe stress "
                "detected. Inspect the affected area "
                "and consider further testing."
            )

            risk = "High"


        # ======================================
        # RETURN AI RESULT
        # ======================================

        return {

            "condition": condition,

            "confidence": confidence,

            "risk": risk,

            "recommendation": recommendation,

            "probabilities": {

                label: float(
                    probability
                )

                for label, probability
                in zip(
                    self.labels,
                    probabilities
                )

            }

        }


# ==========================================
# CREATE AI SYSTEM
# ==========================================

crop_ai = CropHealthAI()