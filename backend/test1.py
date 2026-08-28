import numpy as np

from hyperspectral import analyze_hyperspectral_cube


# Simulated hyperspectral cube
height = 200
width = 200
bands = 20

data = np.random.rand(height, width, bands).astype(np.float32)


# Analyze the cube
result = analyze_hyperspectral_cube(
    data,
    red_index=5,
    red_edge_index=10,
    nir_index=15
)


print("================================")
print("RESONANCE HYPERSCAN AI")
print("HYPERSPECTRAL PROCESSOR TEST")
print("================================")

print("Image height:", result["height"])
print("Image width:", result["width"])
print("Spectral bands:", result["bands"])

print()
print("Average NDVI:", round(result["average_ndvi"], 4))
print("Average NDRE:", round(result["average_ndre"], 4))

print()
print("Processor test successful!")