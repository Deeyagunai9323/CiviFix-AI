export async function prepareAvatar(file) {
  if (!file) {
    throw new Error("Please select an image.");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Please select JPG, PNG or WebP.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Image must be under 10 MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("Unable to read image."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () =>
        reject(new Error("Invalid image."));

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");

          canvas.width = 320;
          canvas.height = 320;

          const ctx = canvas.getContext("2d");

          if (!ctx) {
            throw new Error("Image processing unavailable.");
          }

          const size = Math.min(img.width, img.height);

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, 320, 320);

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";

          ctx.drawImage(
            img,
            (img.width - size) / 2,
            (img.height - size) / 2,
            size,
            size,
            0,
            0,
            320,
            320
          );

          resolve(canvas.toDataURL("image/jpeg", 0.8));
        } catch (error) {
          reject(error);
        }
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}
