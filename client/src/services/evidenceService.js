
export async function prepareEvidence(file) {
  if (
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    throw new Error("Choose a JPG, PNG or WebP photograph.");
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Select an image smaller than 15 MB.");
  }

  const url = URL.createObjectURL(file);

  try {
    const img = new Image();

    img.src = url;

    await img.decode();

    const scale = Math.min(
      1,
      900 / Math.max(img.naturalWidth, img.naturalHeight)
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(
      1,
      Math.round(img.naturalWidth * scale)
    );

    canvas.height = Math.max(
      1,
      Math.round(img.naturalHeight * scale)
    );

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Image processing unavailable.");
    }

    ctx.fillStyle = "#fff";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.drawImage(
      img,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas.toDataURL("image/jpeg", 0.68);

  } finally {
    URL.revokeObjectURL(url);
  }
}
