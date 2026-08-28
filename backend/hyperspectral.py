import numpy as np


def calculate_ndvi(red_band, nir_band):
    """
    Calculate NDVI from Red and Near-Infrared bands.
    """

    red_band = red_band.astype(np.float32)
    nir_band = nir_band.astype(np.float32)

    ndvi = (nir_band - red_band) / (
        nir_band + red_band + 1e-10
    )

    return np.clip(ndvi, -1, 1)


def calculate_ndre(red_edge_band, nir_band):
    """
    Calculate NDRE using Red Edge and Near-Infrared bands.
    """

    red_edge_band = red_edge_band.astype(np.float32)
    nir_band = nir_band.astype(np.float32)

    ndre = (nir_band - red_edge_band) / (
        nir_band + red_edge_band + 1e-10
    )

    return np.clip(ndre, -1, 1)


def analyze_hyperspectral_cube(data, red_index, red_edge_index, nir_index):
    """
    Analyze a hyperspectral data cube.

    Expected shape:
        height × width × spectral_bands
    """

    if data.ndim != 3:
        raise ValueError(
            "Hyperspectral data must have 3 dimensions: "
            "height × width × bands"
        )

    number_of_bands = data.shape[2]

    for index in [red_index, red_edge_index, nir_index]:
        if index < 0 or index >= number_of_bands:
            raise ValueError(
                f"Band index {index} is outside the available "
                f"range 0-{number_of_bands - 1}"
            )

    red = data[:, :, red_index]
    red_edge = data[:, :, red_edge_index]
    nir = data[:, :, nir_index]

    ndvi = calculate_ndvi(red, nir)
    ndre = calculate_ndre(red_edge, nir)

    return {
        "ndvi": ndvi,
        "ndre": ndre,
        "average_ndvi": float(np.mean(ndvi)),
        "average_ndre": float(np.mean(ndre)),
        "height": data.shape[0],
        "width": data.shape[1],
        "bands": data.shape[2],
    }