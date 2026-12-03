
import { useEffect, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

export default function Avatar({
  user,
  className = "",
  size = "normal"
}) {
  const avatar = user?.avatar || "";
  const [image, setImage] = useState("");

  useEffect(() => {
    setImage("");

    if (!avatar) return;

    // Preview newly selected photo
    if (avatar.startsWith("data:image/")) {
      setImage(avatar);
      return;
    }

    // Allow only protected backend media paths
    if (!/^\/api\/media\/[a-f0-9-]{36}$/i.test(avatar)) {
      return;
    }

    const controller = new AbortController();
    let objectURL;
    let active = true;

    async function loadAvatar() {
      try {
        const token = localStorage.getItem("token");

        if (!token) return;

        const endpoint = avatar.replace(/^\/api/, "");

        const response = await fetch(
          `${API_BASE_URL}${endpoint}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        if (!response.ok) {
          throw new Error(
            `Avatar request failed: ${response.status}`
          );
        }

        const blob = await response.blob();

        if (!blob.type.startsWith("image/")) {
          throw new Error("Invalid profile image.");
        }

        if (
          !active ||
          localStorage.getItem("token") !== token
        ) return;

        objectURL = URL.createObjectURL(blob);
        setImage(objectURL);

      } catch (error) {
        if (error.name !== "AbortError") {
          console.error(
            "Profile photo error:",
            error.message
          );
        }
      }
    }

    loadAvatar();

    return () => {
      active = false;
      controller.abort();

      if (objectURL) {
        URL.revokeObjectURL(objectURL);
      }
    };

  }, [avatar]);

  return (
    <span
      className={`cf-avatar cf-avatar--${size} ${className}`}
      aria-hidden="true"
    >
      {image ? (
        <img
          src={image}
          alt=""
          onError={() => setImage("")}
        />
      ) : (
        (user?.fullName?.trim()?.[0] ?? "?").toUpperCase()
      )}
    </span>
  );
}
