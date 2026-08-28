import numpy as np

from ai_model import crop_ai


# Simulated unknown plant
plant_spectrum = np.random.rand(20)

result = crop_ai.predict(plant_spectrum)

print("================================")
print("RESONANCE HYPERSCAN AI")
print("AI CROP ANALYSIS")
print("================================")

print()
print("Prediction:", result["condition"])
print(
    "Confidence:",
    round(result["confidence"] * 100, 2),
    "%"
)

print()
print("Probability breakdown:")

for label, probability in result["probabilities"].items():
    print(
        f"{label}: "
        f"{probability * 100:.2f}%"
    )